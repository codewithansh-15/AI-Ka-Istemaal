import { NextRequest, NextResponse } from "next/server";
import { createTask, recordAuditLog } from "@/lib/db";
import { checkRateLimit, rateLimitResponse, toSafeErrorMessage, verifyApiAuth, verifySameOrigin } from "@/lib/security";
import { sanitizeText } from "@/lib/validation";
import {
  AiAssistantMode,
  AiAttachmentMeta,
  appendAiMessage,
  createAiConversation,
  deleteAiMessage,
  getAiConversation,
  getAiPreferences,
  getAiUsageSummary,
  listAiConversations,
  listAiMemories,
  listAiMessages,
  recordAiUsage,
  resolveOwnerKey,
  setAiMessageFeedback,
  updateAiConversation,
  upsertAiMemory,
} from "@/lib/ai-store";
import { buildContextWindow } from "@/lib/ai-context";
import { getModelCatalog, getProviderSummary, streamModelResponse } from "@/lib/ai-providers";
import { runWorkspaceAgentTools } from "@/lib/ai-tools";

const ALLOWED_MODES = new Set<AiAssistantMode>(["assistant", "coding", "research", "files"]);

export async function GET(request: NextRequest) {
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "ai_chat_read", 120, 60_000, auth.actorId);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const ownerKey = resolveOwnerKey(request);
  const { searchParams } = new URL(request.url);
  const conversationId = searchParams.get("conversationId") ?? "";
  const q = searchParams.get("q") ?? undefined;
  const includeArchived = searchParams.get("archived") === "true";

  const conversations = listAiConversations(ownerKey, { q, includeArchived });
  const activeConv = conversationId ? getAiConversation(ownerKey, conversationId) : conversations[0] ?? null;
  const messages = activeConv ? listAiMessages(ownerKey, activeConv.id) : [];

  return NextResponse.json({
    models: getModelCatalog(),
    providers: getProviderSummary(),
    preferences: getAiPreferences(ownerKey),
    usage: getAiUsageSummary(ownerKey),
    conversations,
    activeConversation: activeConv,
    messages,
  });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "ai_chat_write", 30, 60_000, auth.actorId);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const ownerKey = resolveOwnerKey(request);
  const usage = getAiUsageSummary(ownerKey);
  if (usage.dailyRequests >= usage.dailyLimit) {
    return NextResponse.json(
      { error: `Daily AI request quota reached (${usage.dailyLimit}/day). Try again tomorrow.` },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as {
      conversationId?: string;
      query?: string;
      mode?: AiAssistantMode;
      modelId?: string;
      attachments?: AiAttachmentMeta[];
      regenerate?: boolean;
    };

    const query = sanitizeText(body.query ?? "", 6000);
    const attachments = Array.isArray(body.attachments) ? body.attachments.slice(0, 4) : [];
    if (!query && attachments.length === 0) {
      return NextResponse.json({ error: "Please enter a prompt or attach a file." }, { status: 400 });
    }

    const preferences = getAiPreferences(ownerKey);
    const mode: AiAssistantMode = body.mode && ALLOWED_MODES.has(body.mode) ? body.mode : "assistant";
    const modelId = sanitizeText(body.modelId, 80) || preferences.defaultModel || "aki-local-core";

    let conversation = body.conversationId ? getAiConversation(ownerKey, body.conversationId) : null;
    if (!conversation) {
      const autoTitle = sanitizeText(query || attachments[0]?.name || "New Conversation", 64);
      conversation = createAiConversation(ownerKey, { title: autoTitle, mode, modelId });
    } else if (conversation.title === "New Conversation" && query) {
      updateAiConversation(ownerKey, conversation.id, { title: sanitizeText(query, 64), mode, modelId });
    }

    const priorMessages = listAiMessages(ownerKey, conversation.id, 60);
    if (!body.regenerate) {
      appendAiMessage({
        ownerKey,
        conversationId: conversation.id,
        role: "user",
        content: query || `[Uploaded ${attachments.length} attachment(s)]`,
        attachments,
      });
    }

    // Extract explicit "remember ..." preference when memory is enabled
    const rememberMatch = query.match(/^(?:remember|yaad rakhna|note that)\s+(?:that\s+)?(.+)/i);
    if (rememberMatch && preferences.enabledMemory) {
      try {
        upsertAiMemory({
          ownerKey,
          layer: "long",
          label: `Note (${new Date().toLocaleDateString()})`,
          content: rememberMatch[1],
          source: "user",
        });
      } catch {
        // Sensitive secret rejected automatically; keep chat uninterrupted
      }
    }

    const startedAt = Date.now();
    const tools = runWorkspaceAgentTools({ query, mode, attachments });
    const memories = listAiMemories(ownerKey);
    const context = buildContextWindow({
      ownerKey,
      conversationId: conversation.id,
      existingSummary: conversation.summary,
      userQuery: query,
      mode,
      allMessages: priorMessages,
      memories,
      preferences,
      toolContextSnapshot: tools.contextSnapshot,
      detectedLang: tools.detectedLang,
    });

    const allCitations = [...tools.citations, ...context.memoryCitations];
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const sendEvent = (event: string, data: unknown) => {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        };

        try {
          sendEvent("meta", {
            conversationId: conversation!.id,
            title: conversation!.title,
            modelId,
            tools: tools.toolTraces,
            citations: allCitations,
            proposal: tools.stagedProposal,
          });

          const result = await streamModelResponse({
            modelId,
            query,
            mode,
            context,
            tools,
            attachments,
            preferences,
            signal: request.signal,
            onToken: (delta) => sendEvent("token", { delta }),
          });

          const latencyMs = Math.max(1, Date.now() - startedAt);
          const savedAssistant = appendAiMessage({
            ownerKey,
            conversationId: conversation!.id,
            role: "assistant",
            content: result.fullText,
            modelId: result.modelId,
            provider: result.provider,
            toolCalls: tools.toolTraces,
            citations: allCitations,
            tokensIn: result.tokensIn,
            tokensOut: result.tokensOut,
            costUsd: result.costUsd,
            latencyMs,
          });

          recordAiUsage({
            ownerKey,
            provider: result.provider,
            modelId: result.modelId,
            tokensIn: result.tokensIn,
            tokensOut: result.tokensOut,
            estimatedCostUsd: result.costUsd,
            latencyMs,
            status: "ok",
          });

          sendEvent("done", {
            message: savedAssistant,
            usage: getAiUsageSummary(ownerKey),
            proposal: tools.stagedProposal,
          });
          controller.close();
        } catch (err) {
          const msg = err instanceof Error ? err.message : "AI stream error.";
          recordAiUsage({
            ownerKey,
            provider: "error",
            modelId,
            tokensIn: context.totalPromptTokensEst,
            tokensOut: 0,
            estimatedCostUsd: 0,
            latencyMs: Math.max(1, Date.now() - startedAt),
            status: "error",
          });
          sendEvent("error", { error: msg });
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Failed to initialize AI chat stream.") },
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

  const rl = checkRateLimit(request, "ai_chat_patch", 60, 60_000, auth.actorId);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  const ownerKey = resolveOwnerKey(request);

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = String(body.action ?? "");

    if (action === "feedback") {
      const messageId = sanitizeText(body.messageId, 60);
      const fb = body.feedback === "up" || body.feedback === "down" ? body.feedback : null;
      const ok = setAiMessageFeedback(ownerKey, messageId, fb);
      return NextResponse.json({ ok });
    }

    if (action === "delete_message") {
      const ok = deleteAiMessage(ownerKey, sanitizeText(body.messageId, 60));
      return NextResponse.json({ ok });
    }

    if (action === "approve_proposal") {
      const title = sanitizeText(body.title, 160);
      if (!title) return NextResponse.json({ error: "Task title required." }, { status: 400 });
      const priority = body.priority === "P1" || body.priority === "P3" ? body.priority : "P2";
      const task = createTask({ title, priority, status: "inbox", description: "Created via approved AKI AI proposal" });
      recordAuditLog(ownerKey, "ai.approved_task_create", "info", task.id, title);
      return NextResponse.json({ ok: true, task }, { status: 201 });
    }

    return NextResponse.json({ error: "Unsupported AI patch action." }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "AI update failed.") },
      { status: 400 }
    );
  }
}
