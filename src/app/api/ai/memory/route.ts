import { NextRequest, NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/db";
import { checkRateLimit, rateLimitResponse, toSafeErrorMessage, verifyApiAuth, verifySameOrigin } from "@/lib/security";
import { sanitizeText } from "@/lib/validation";
import {
  AiMemoryLayer,
  clearAllAiMemories,
  deleteAiMemory,
  getAiPreferences,
  getAiUsageSummary,
  listAiMemories,
  resolveOwnerKey,
  updateAiMemory,
  updateAiPreferences,
  upsertAiMemory,
} from "@/lib/ai-store";

const ALLOWED_LAYERS = new Set<AiMemoryLayer>(["short", "long", "contextual"]);

export async function GET(request: NextRequest) {
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "ai_mem_read", 90, 60_000, auth.actorId);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const ownerKey = resolveOwnerKey(request);
  return NextResponse.json({
    memories: listAiMemories(ownerKey),
    preferences: getAiPreferences(ownerKey),
    usage: getAiUsageSummary(ownerKey),
  });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "ai_mem_write", 45, 60_000, auth.actorId);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const ownerKey = resolveOwnerKey(request);
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const layer = typeof body.layer === "string" && ALLOWED_LAYERS.has(body.layer as AiMemoryLayer)
      ? (body.layer as AiMemoryLayer)
      : "long";
    const memory = upsertAiMemory({
      ownerKey,
      layer,
      scopeRef: sanitizeText(body.scopeRef, 80),
      label: sanitizeText(body.label, 120) || "User Note",
      content: sanitizeText(body.content, 600),
      source: "user",
    });
    recordAuditLog(ownerKey, "ai.memory_saved", "info", memory.id, memory.label);
    return NextResponse.json({ memory }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Failed to save memory.") },
      { status: 400 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const ownerKey = resolveOwnerKey(request);
  try {
    const body = (await request.json()) as Record<string, unknown>;
    if (body.type === "preferences") {
      const preferences = updateAiPreferences(ownerKey, {
        enabledMemory: typeof body.enabledMemory === "boolean" ? body.enabledMemory : undefined,
        preferredLanguage:
          body.preferredLanguage === "auto" ||
          body.preferredLanguage === "en" ||
          body.preferredLanguage === "hi" ||
          body.preferredLanguage === "hinglish"
            ? body.preferredLanguage
            : undefined,
        responseStyle:
          body.responseStyle === "concise" ||
          body.responseStyle === "balanced" ||
          body.responseStyle === "detailed" ||
          body.responseStyle === "technical"
            ? body.responseStyle
            : undefined,
        responseLength:
          body.responseLength === "short" || body.responseLength === "medium" || body.responseLength === "long"
            ? body.responseLength
            : undefined,
        customInstructions: typeof body.customInstructions === "string" ? body.customInstructions : undefined,
        defaultModel: typeof body.defaultModel === "string" ? body.defaultModel : undefined,
        temperature: typeof body.temperature === "number" ? body.temperature : undefined,
        maxTokens: typeof body.maxTokens === "number" ? body.maxTokens : undefined,
        voiceLang:
          body.voiceLang === "en-IN" || body.voiceLang === "en-US" || body.voiceLang === "hi-IN"
            ? body.voiceLang
            : undefined,
        voiceEnabled: typeof body.voiceEnabled === "boolean" ? body.voiceEnabled : undefined,
      });
      return NextResponse.json({ preferences });
    }

    const id = sanitizeText(body.id, 60);
    if (!id) return NextResponse.json({ error: "Memory id required." }, { status: 400 });
    const memory = updateAiMemory(ownerKey, id, {
      label: typeof body.label === "string" ? body.label : undefined,
      content: typeof body.content === "string" ? body.content : undefined,
      enabled: typeof body.enabled === "boolean" ? body.enabled : undefined,
    });
    if (!memory) return NextResponse.json({ error: "Memory not found." }, { status: 404 });
    return NextResponse.json({ memory });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Failed to update AI settings/memory.") },
      { status: 400 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const ownerKey = resolveOwnerKey(request);
  const { searchParams } = new URL(request.url);
  if (searchParams.get("all") === "true") {
    const cleared = clearAllAiMemories(ownerKey);
    recordAuditLog(ownerKey, "ai.memory_cleared_all", "security", ownerKey, `${cleared} memories deleted`);
    return NextResponse.json({ cleared });
  }
  const id = sanitizeText(searchParams.get("id") ?? "", 60);
  if (!id) return NextResponse.json({ error: "Memory id required." }, { status: 400 });
  const deleted = deleteAiMemory(ownerKey, id);
  if (!deleted) return NextResponse.json({ error: "Memory not found." }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
