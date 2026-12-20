import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, rateLimitResponse, toSafeErrorMessage, verifyApiAuth, verifySameOrigin } from "@/lib/security";
import { sanitizeText } from "@/lib/validation";
import {
  AiAssistantMode,
  createAiConversation,
  deleteAiConversation,
  getAiConversation,
  listAiConversations,
  listAiMessages,
  resolveOwnerKey,
  updateAiConversation,
} from "@/lib/ai-store";

export async function GET(request: NextRequest) {
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "ai_conv_read", 90, 60_000, auth.actorId);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const ownerKey = resolveOwnerKey(request);
  const { searchParams } = new URL(request.url);
  const exportId = searchParams.get("exportId");

  if (exportId) {
    const conv = getAiConversation(ownerKey, exportId);
    if (!conv) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    const messages = listAiMessages(ownerKey, conv.id, 500);
    return NextResponse.json(
      { exportedAt: new Date().toISOString(), conversation: conv, messages },
      {
        headers: {
          "Content-Disposition": `attachment; filename="aki-chat-${conv.id}.json"`,
        },
      }
    );
  }

  const q = searchParams.get("q") ?? undefined;
  const includeArchived = searchParams.get("archived") === "true";
  return NextResponse.json({ conversations: listAiConversations(ownerKey, { q, includeArchived }) });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "ai_conv_write", 45, 60_000, auth.actorId);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const ownerKey = resolveOwnerKey(request);
  try {
    const body = (await request.json().catch(() => ({}))) as {
      title?: string;
      mode?: AiAssistantMode;
      modelId?: string;
    };
    const conversation = createAiConversation(ownerKey, body);
    return NextResponse.json({ conversation }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Failed to create conversation.") },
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
    const id = sanitizeText(body.id, 60);
    if (!id) return NextResponse.json({ error: "Conversation id required." }, { status: 400 });
    const updated = updateAiConversation(ownerKey, id, {
      title: typeof body.title === "string" ? body.title : undefined,
      pinned: typeof body.pinned === "boolean" ? body.pinned : undefined,
      archived: typeof body.archived === "boolean" ? body.archived : undefined,
    });
    if (!updated) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    return NextResponse.json({ conversation: updated });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Failed to update conversation.") },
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
  const id = sanitizeText(searchParams.get("id") ?? "", 60);
  if (!id) return NextResponse.json({ error: "Conversation id required." }, { status: 400 });
  const deleted = deleteAiConversation(ownerKey, id);
  if (!deleted) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
