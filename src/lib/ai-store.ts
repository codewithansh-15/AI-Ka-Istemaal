import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySignedSessionToken } from "./auth";
import { getAuthSessionUser, getDb } from "./db";
import { sanitizeText } from "./validation";

export type AiAssistantMode = "assistant" | "coding" | "research" | "files";
export type AiMemoryLayer = "short" | "long" | "contextual";

export interface AiConversationRecord {
  id: string;
  ownerKey: string;
  title: string;
  mode: AiAssistantMode;
  modelId: string;
  pinned: boolean;
  archived: boolean;
  summary: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiToolTrace {
  name: string;
  status: "completed" | "error";
  summary: string;
  durationMs: number;
}

export interface AiAttachmentMeta {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  kind: "document" | "image";
  extractedText?: string;
  previewDataUrl?: string;
  metricsSummary?: string;
}

export interface AiCitationItem {
  id: string;
  title: string;
  sourceType: "workspace_resource" | "workspace_task" | "workspace_goal" | "workspace_event" | "uploaded_file" | "memory" | "provider";
  href?: string;
  snippet?: string;
  verified: boolean;
}

export interface AiMessageRecord {
  id: string;
  conversationId: string;
  ownerKey: string;
  role: "user" | "assistant" | "system";
  content: string;
  modelId: string;
  provider: string;
  toolCalls: AiToolTrace[];
  attachments: AiAttachmentMeta[];
  citations: AiCitationItem[];
  feedback: "up" | "down" | null;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  latencyMs: number;
  createdAt: string;
}

export interface AiMemoryRecord {
  id: string;
  ownerKey: string;
  layer: AiMemoryLayer;
  scopeRef: string;
  label: string;
  content: string;
  source: "user" | "assistant" | "workspace";
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AiPreferencesRecord {
  ownerKey: string;
  enabledMemory: boolean;
  preferredLanguage: "auto" | "en" | "hi" | "hinglish";
  responseStyle: "concise" | "balanced" | "detailed" | "technical";
  responseLength: "short" | "medium" | "long";
  customInstructions: string;
  defaultModel: string;
  temperature: number;
  maxTokens: number;
  voiceLang: "en-IN" | "en-US" | "hi-IN";
  voiceEnabled: boolean;
  updatedAt: string;
}

export interface AiUsageSummary {
  totalRequests: number;
  totalTokensIn: number;
  totalTokensOut: number;
  totalCostUsd: number;
  dailyRequests: number;
  dailyLimit: number;
  byProvider: Array<{ provider: string; requests: number; tokens: number; costUsd: number }>;
}

const SECRET_MEMORY_PATTERNS = [
  /aki_live_[a-zA-Z0-9_-]{8,}/i,
  /sk-[a-zA-Z0-9_-]{16,}/,
  /AIza[0-9A-Za-z_-]{20,}/,
  /(?:password|passwd|passphrase|secret|private[_ ]?key)\s*[:=]\s*\S+/i,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
];

export function containsSensitiveSecret(text: string): boolean {
  return SECRET_MEMORY_PATTERNS.some((rx) => rx.test(text));
}

export function resolveOwnerKey(request?: NextRequest): string {
  if (!request) return "local-owner";
  const cookieVal = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const rawToken = cookieVal ? verifySignedSessionToken(cookieVal) : null;
  if (!rawToken) return "local-owner";
  const user = getAuthSessionUser(rawToken);
  return user ? `user:${user.id}` : "local-owner";
}

function nowIso(): string {
  return new Date().toISOString();
}

export function getAiPreferences(ownerKey: string): AiPreferencesRecord {
  const db = getDb();
  const row = db.prepare("SELECT * FROM ai_preferences WHERE owner_key = ?").get(ownerKey) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    const def: AiPreferencesRecord = {
      ownerKey,
      enabledMemory: true,
      preferredLanguage: "auto",
      responseStyle: "balanced",
      responseLength: "medium",
      customInstructions: "",
      defaultModel: "aki-local-core",
      temperature: 0.4,
      maxTokens: 1400,
      voiceLang: "en-IN",
      voiceEnabled: true,
      updatedAt: nowIso(),
    };
    db.prepare(
      `INSERT OR IGNORE INTO ai_preferences (
        owner_key, enabled_memory, preferred_language, response_style, response_length,
        custom_instructions, default_model, temperature, max_tokens, voice_lang, voice_enabled, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      def.ownerKey,
      1,
      def.preferredLanguage,
      def.responseStyle,
      def.responseLength,
      def.customInstructions,
      def.defaultModel,
      def.temperature,
      def.maxTokens,
      def.voiceLang,
      1,
      def.updatedAt
    );
    return def;
  }
  return {
    ownerKey: String(row.owner_key),
    enabledMemory: Boolean(row.enabled_memory),
    preferredLanguage: String(row.preferred_language) as AiPreferencesRecord["preferredLanguage"],
    responseStyle: String(row.response_style) as AiPreferencesRecord["responseStyle"],
    responseLength: String(row.response_length) as AiPreferencesRecord["responseLength"],
    customInstructions: String(row.custom_instructions ?? ""),
    defaultModel: String(row.default_model ?? "aki-local-core"),
    temperature: Number(row.temperature ?? 0.4),
    maxTokens: Number(row.max_tokens ?? 1400),
    voiceLang: String(row.voice_lang ?? "en-IN") as AiPreferencesRecord["voiceLang"],
    voiceEnabled: Boolean(row.voice_enabled),
    updatedAt: String(row.updated_at),
  };
}

export function updateAiPreferences(
  ownerKey: string,
  patch: Partial<Omit<AiPreferencesRecord, "ownerKey" | "updatedAt">>
): AiPreferencesRecord {
  const current = getAiPreferences(ownerKey);
  if (patch.customInstructions && containsSensitiveSecret(patch.customInstructions)) {
    throw new Error("Custom instructions cannot contain API keys, passwords, or private secrets.");
  }
  const next: AiPreferencesRecord = {
    ...current,
    enabledMemory: patch.enabledMemory ?? current.enabledMemory,
    preferredLanguage: patch.preferredLanguage ?? current.preferredLanguage,
    responseStyle: patch.responseStyle ?? current.responseStyle,
    responseLength: patch.responseLength ?? current.responseLength,
    customInstructions:
      patch.customInstructions !== undefined ? sanitizeText(patch.customInstructions, 1000) : current.customInstructions,
    defaultModel: patch.defaultModel ? sanitizeText(patch.defaultModel, 80) : current.defaultModel,
    temperature:
      patch.temperature !== undefined && Number.isFinite(patch.temperature)
        ? Math.max(0, Math.min(1.5, patch.temperature))
        : current.temperature,
    maxTokens:
      patch.maxTokens !== undefined && Number.isFinite(patch.maxTokens)
        ? Math.max(256, Math.min(4096, Math.round(patch.maxTokens)))
        : current.maxTokens,
    voiceLang: patch.voiceLang ?? current.voiceLang,
    voiceEnabled: patch.voiceEnabled ?? current.voiceEnabled,
    updatedAt: nowIso(),
  };

  getDb()
    .prepare(
      `UPDATE ai_preferences SET
        enabled_memory = ?, preferred_language = ?, response_style = ?, response_length = ?,
        custom_instructions = ?, default_model = ?, temperature = ?, max_tokens = ?,
        voice_lang = ?, voice_enabled = ?, updated_at = ?
       WHERE owner_key = ?`
    )
    .run(
      next.enabledMemory ? 1 : 0,
      next.preferredLanguage,
      next.responseStyle,
      next.responseLength,
      next.customInstructions,
      next.defaultModel,
      next.temperature,
      next.maxTokens,
      next.voiceLang,
      next.voiceEnabled ? 1 : 0,
      next.updatedAt,
      ownerKey
    );

  return next;
}

function mapConversationRow(row: Record<string, unknown>): AiConversationRecord {
  return {
    id: String(row.id),
    ownerKey: String(row.owner_key),
    title: String(row.title),
    mode: String(row.mode) as AiAssistantMode,
    modelId: String(row.model_id),
    pinned: Boolean(row.pinned),
    archived: Boolean(row.archived),
    summary: String(row.summary ?? ""),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function listAiConversations(
  ownerKey: string,
  opts?: { q?: string; includeArchived?: boolean }
): AiConversationRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM ai_conversations WHERE owner_key = ? ${
        opts?.includeArchived ? "" : "AND archived = 0"
      } ORDER BY pinned DESC, updated_at DESC LIMIT 80`
    )
    .all(ownerKey) as Array<Record<string, unknown>>;

  const mapped = rows.map(mapConversationRow);
  const q = opts?.q?.trim().toLowerCase();
  if (!q) return mapped;
  return mapped.filter((c) => c.title.toLowerCase().includes(q) || c.summary.toLowerCase().includes(q));
}

export function getAiConversation(ownerKey: string, id: string): AiConversationRecord | null {
  const row = getDb()
    .prepare("SELECT * FROM ai_conversations WHERE id = ? AND owner_key = ?")
    .get(id, ownerKey) as Record<string, unknown> | undefined;
  return row ? mapConversationRow(row) : null;
}

export function createAiConversation(
  ownerKey: string,
  input?: { title?: string; mode?: AiAssistantMode; modelId?: string }
): AiConversationRecord {
  const id = `conv-${crypto.randomBytes(6).toString("hex")}`;
  const ts = nowIso();
  const rec: AiConversationRecord = {
    id,
    ownerKey,
    title: sanitizeText(input?.title, 120) || "New Conversation",
    mode: input?.mode ?? "assistant",
    modelId: sanitizeText(input?.modelId, 80) || "aki-local-core",
    pinned: false,
    archived: false,
    summary: "",
    createdAt: ts,
    updatedAt: ts,
  };
  getDb()
    .prepare(
      `INSERT INTO ai_conversations (id, owner_key, title, mode, model_id, pinned, archived, summary, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 0, 0, '', ?, ?)`
    )
    .run(rec.id, rec.ownerKey, rec.title, rec.mode, rec.modelId, rec.createdAt, rec.updatedAt);
  return rec;
}

export function updateAiConversation(
  ownerKey: string,
  id: string,
  patch: Partial<Pick<AiConversationRecord, "title" | "mode" | "modelId" | "pinned" | "archived" | "summary">>
): AiConversationRecord | null {
  const existing = getAiConversation(ownerKey, id);
  if (!existing) return null;
  const next: AiConversationRecord = {
    ...existing,
    title: patch.title !== undefined ? sanitizeText(patch.title, 120) || existing.title : existing.title,
    mode: patch.mode ?? existing.mode,
    modelId: patch.modelId !== undefined ? sanitizeText(patch.modelId, 80) || existing.modelId : existing.modelId,
    pinned: patch.pinned ?? existing.pinned,
    archived: patch.archived ?? existing.archived,
    summary: patch.summary !== undefined ? sanitizeText(patch.summary, 1500) : existing.summary,
    updatedAt: nowIso(),
  };
  getDb()
    .prepare(
      `UPDATE ai_conversations SET title = ?, mode = ?, model_id = ?, pinned = ?, archived = ?, summary = ?, updated_at = ?
       WHERE id = ? AND owner_key = ?`
    )
    .run(
      next.title,
      next.mode,
      next.modelId,
      next.pinned ? 1 : 0,
      next.archived ? 1 : 0,
      next.summary,
      next.updatedAt,
      id,
      ownerKey
    );
  return next;
}

export function deleteAiConversation(ownerKey: string, id: string): boolean {
  const res = getDb().prepare("DELETE FROM ai_conversations WHERE id = ? AND owner_key = ?").run(id, ownerKey);
  return Number(res.changes ?? 0) > 0;
}

function safeParseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== "string" || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function listAiMessages(ownerKey: string, conversationId: string, limit = 100): AiMessageRecord[] {
  const rows = getDb()
    .prepare("SELECT * FROM ai_messages WHERE conversation_id = ? AND owner_key = ? ORDER BY created_at ASC LIMIT ?")
    .all(conversationId, ownerKey, limit) as Array<Record<string, unknown>>;

  return rows.map((row) => ({
    id: String(row.id),
    conversationId: String(row.conversation_id),
    ownerKey: String(row.owner_key),
    role: String(row.role) as AiMessageRecord["role"],
    content: String(row.content),
    modelId: String(row.model_id ?? ""),
    provider: String(row.provider ?? ""),
    toolCalls: safeParseJson<AiToolTrace[]>(row.tool_calls_json, []),
    attachments: safeParseJson<AiAttachmentMeta[]>(row.attachments_json, []),
    citations: safeParseJson<AiCitationItem[]>(row.citations_json, []),
    feedback: (row.feedback === "up" || row.feedback === "down" ? row.feedback : null) as "up" | "down" | null,
    tokensIn: Number(row.tokens_in ?? 0),
    tokensOut: Number(row.tokens_out ?? 0),
    costUsd: Number(row.cost_usd ?? 0),
    latencyMs: Number(row.latency_ms ?? 0),
    createdAt: String(row.created_at),
  }));
}

export function appendAiMessage(input: {
  ownerKey: string;
  conversationId: string;
  role: "user" | "assistant" | "system";
  content: string;
  modelId?: string;
  provider?: string;
  toolCalls?: AiToolTrace[];
  attachments?: AiAttachmentMeta[];
  citations?: AiCitationItem[];
  tokensIn?: number;
  tokensOut?: number;
  costUsd?: number;
  latencyMs?: number;
}): AiMessageRecord {
  const id = `msg-${crypto.randomBytes(6).toString("hex")}`;
  const ts = nowIso();
  const sanitizedAttachments = (input.attachments ?? []).map((a) => ({
    id: a.id,
    name: sanitizeText(a.name, 140),
    mimeType: sanitizeText(a.mimeType, 80),
    sizeBytes: a.sizeBytes,
    kind: a.kind,
    metricsSummary: a.metricsSummary ? sanitizeText(a.metricsSummary, 240) : undefined,
  }));

  const rec: AiMessageRecord = {
    id,
    conversationId: input.conversationId,
    ownerKey: input.ownerKey,
    role: input.role,
    content: input.content,
    modelId: input.modelId ?? "",
    provider: input.provider ?? "",
    toolCalls: input.toolCalls ?? [],
    attachments: sanitizedAttachments,
    citations: input.citations ?? [],
    feedback: null,
    tokensIn: input.tokensIn ?? 0,
    tokensOut: input.tokensOut ?? 0,
    costUsd: input.costUsd ?? 0,
    latencyMs: input.latencyMs ?? 0,
    createdAt: ts,
  };

  const db = getDb();
  db.prepare(
    `INSERT INTO ai_messages (
      id, conversation_id, owner_key, role, content, model_id, provider,
      tool_calls_json, attachments_json, citations_json, feedback,
      tokens_in, tokens_out, cost_usd, latency_ms, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?)`
  ).run(
    rec.id,
    rec.conversationId,
    rec.ownerKey,
    rec.role,
    rec.content,
    rec.modelId,
    rec.provider,
    JSON.stringify(rec.toolCalls),
    JSON.stringify(rec.attachments),
    JSON.stringify(rec.citations),
    rec.tokensIn,
    rec.tokensOut,
    rec.costUsd,
    rec.latencyMs,
    rec.createdAt
  );

  db.prepare("UPDATE ai_conversations SET updated_at = ? WHERE id = ? AND owner_key = ?").run(
    ts,
    input.conversationId,
    input.ownerKey
  );
  return rec;
}

export function setAiMessageFeedback(ownerKey: string, messageId: string, feedback: "up" | "down" | null): boolean {
  const res = getDb()
    .prepare("UPDATE ai_messages SET feedback = ? WHERE id = ? AND owner_key = ?")
    .run(feedback, messageId, ownerKey);
  return Number(res.changes ?? 0) > 0;
}

export function deleteAiMessage(ownerKey: string, messageId: string): boolean {
  const res = getDb().prepare("DELETE FROM ai_messages WHERE id = ? AND owner_key = ?").run(messageId, ownerKey);
  return Number(res.changes ?? 0) > 0;
}

export function listAiMemories(ownerKey: string, layer?: AiMemoryLayer): AiMemoryRecord[] {
  const rows = (
    layer
      ? getDb()
          .prepare("SELECT * FROM ai_memories WHERE owner_key = ? AND layer = ? ORDER BY updated_at DESC")
          .all(ownerKey, layer)
      : getDb().prepare("SELECT * FROM ai_memories WHERE owner_key = ? ORDER BY updated_at DESC").all(ownerKey)
  ) as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    ownerKey: String(r.owner_key),
    layer: String(r.layer) as AiMemoryLayer,
    scopeRef: String(r.scope_ref ?? ""),
    label: String(r.label),
    content: String(r.content),
    source: String(r.source) as AiMemoryRecord["source"],
    enabled: Boolean(r.enabled),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

export function upsertAiMemory(input: {
  ownerKey: string;
  layer: AiMemoryLayer;
  scopeRef?: string;
  label: string;
  content: string;
  source?: "user" | "assistant" | "workspace";
}): AiMemoryRecord {
  const cleanContent = sanitizeText(input.content, 600);
  const cleanLabel = sanitizeText(input.label, 120) || "Preference";
  if (!cleanContent) {
    throw new Error("Memory content cannot be empty.");
  }
  if (containsSensitiveSecret(cleanContent) || containsSensitiveSecret(cleanLabel)) {
    throw new Error("Security policy blocks storing passwords, API keys, or private tokens in AI memory.");
  }

  const db = getDb();
  const ts = nowIso();
  const existing = db
    .prepare("SELECT id FROM ai_memories WHERE owner_key = ? AND layer = ? AND lower(label) = lower(?) LIMIT 1")
    .get(input.ownerKey, input.layer, cleanLabel) as { id: string } | undefined;

  if (existing) {
    db.prepare("UPDATE ai_memories SET content = ?, scope_ref = ?, updated_at = ? WHERE id = ? AND owner_key = ?").run(
      cleanContent,
      sanitizeText(input.scopeRef, 80),
      ts,
      existing.id,
      input.ownerKey
    );
    return listAiMemories(input.ownerKey).find((m) => m.id === existing.id)!;
  }

  const id = `mem-${crypto.randomBytes(6).toString("hex")}`;
  db.prepare(
    `INSERT INTO ai_memories (id, owner_key, layer, scope_ref, label, content, source, enabled, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
  ).run(
    id,
    input.ownerKey,
    input.layer,
    sanitizeText(input.scopeRef, 80),
    cleanLabel,
    cleanContent,
    input.source ?? "user",
    ts,
    ts
  );
  return listAiMemories(input.ownerKey).find((m) => m.id === id)!;
}

export function updateAiMemory(
  ownerKey: string,
  id: string,
  patch: { label?: string; content?: string; enabled?: boolean }
): AiMemoryRecord | null {
  const existing = listAiMemories(ownerKey).find((m) => m.id === id);
  if (!existing) return null;
  const nextLabel = patch.label !== undefined ? sanitizeText(patch.label, 120) || existing.label : existing.label;
  const nextContent = patch.content !== undefined ? sanitizeText(patch.content, 600) : existing.content;
  if (!nextContent || containsSensitiveSecret(nextContent) || containsSensitiveSecret(nextLabel)) {
    throw new Error("Memory cannot be empty or contain credentials/API keys.");
  }
  const nextEnabled = patch.enabled ?? existing.enabled;
  const ts = nowIso();
  getDb()
    .prepare("UPDATE ai_memories SET label = ?, content = ?, enabled = ?, updated_at = ? WHERE id = ? AND owner_key = ?")
    .run(nextLabel, nextContent, nextEnabled ? 1 : 0, ts, id, ownerKey);
  return { ...existing, label: nextLabel, content: nextContent, enabled: nextEnabled, updatedAt: ts };
}

export function deleteAiMemory(ownerKey: string, id: string): boolean {
  const res = getDb().prepare("DELETE FROM ai_memories WHERE id = ? AND owner_key = ?").run(id, ownerKey);
  return Number(res.changes ?? 0) > 0;
}

export function clearAllAiMemories(ownerKey: string): number {
  const res = getDb().prepare("DELETE FROM ai_memories WHERE owner_key = ?").run(ownerKey);
  return Number(res.changes ?? 0);
}

export function recordAiUsage(input: {
  ownerKey: string;
  provider: string;
  modelId: string;
  tokensIn: number;
  tokensOut: number;
  estimatedCostUsd: number;
  latencyMs: number;
  status?: "ok" | "error";
}): void {
  const id = `use-${crypto.randomBytes(6).toString("hex")}`;
  getDb()
    .prepare(
      `INSERT INTO ai_usage_logs (id, owner_key, provider, model_id, tokens_in, tokens_out, estimated_cost_usd, latency_ms, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      id,
      input.ownerKey,
      input.provider,
      input.modelId,
      input.tokensIn,
      input.tokensOut,
      input.estimatedCostUsd,
      input.latencyMs,
      input.status ?? "ok",
      nowIso()
    );
}

export function getAiUsageSummary(ownerKey: string): AiUsageSummary {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT provider, COUNT(*) as requests, SUM(tokens_in) as tin, SUM(tokens_out) as tout, SUM(estimated_cost_usd) as cost
       FROM ai_usage_logs WHERE owner_key = ? GROUP BY provider`
    )
    .all(ownerKey) as Array<{ provider: string; requests: number; tin: number; tout: number; cost: number }>;

  const todayPrefix = nowIso().slice(0, 10);
  const dailyRow = db
    .prepare("SELECT COUNT(*) as cnt FROM ai_usage_logs WHERE owner_key = ? AND created_at LIKE ?")
    .get(ownerKey, `${todayPrefix}%`) as { cnt: number };

  let totalRequests = 0;
  let totalTokensIn = 0;
  let totalTokensOut = 0;
  let totalCostUsd = 0;
  const byProvider = rows.map((r) => {
    totalRequests += Number(r.requests ?? 0);
    totalTokensIn += Number(r.tin ?? 0);
    totalTokensOut += Number(r.tout ?? 0);
    totalCostUsd += Number(r.cost ?? 0);
    return {
      provider: r.provider,
      requests: Number(r.requests ?? 0),
      tokens: Number(r.tin ?? 0) + Number(r.tout ?? 0),
      costUsd: Number(Number(r.cost ?? 0).toFixed(6)),
    };
  });

  return {
    totalRequests,
    totalTokensIn,
    totalTokensOut,
    totalCostUsd: Number(totalCostUsd.toFixed(6)),
    dailyRequests: Number(dailyRow?.cnt ?? 0),
    dailyLimit: 200,
    byProvider,
  };
}
