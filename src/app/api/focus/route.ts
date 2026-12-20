import { NextRequest, NextResponse } from "next/server";
import { listFocusSessions, recordFocusSession } from "@/lib/db";
import { checkRateLimit, rateLimitResponse, toSafeErrorMessage, verifyApiAuth, verifySameOrigin } from "@/lib/security";
import { sanitizeText } from "@/lib/validation";

const ALLOWED_MODES = new Set(["deep_work", "pomodoro", "sprint"]);

export async function GET(request: NextRequest) {
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "focus_read", 90, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  return NextResponse.json({ items: listFocusSessions(20) });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "focus_write", 45, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const rawMins = Number(body.durationMinutes ?? 25);
    const durationMinutes = Number.isFinite(rawMins) ? Math.max(1, Math.min(240, Math.round(rawMins))) : 25;
    const mode = typeof body.mode === "string" && ALLOWED_MODES.has(body.mode) ? body.mode : "deep_work";
    const session = recordFocusSession({
      label: sanitizeText(body.label, 120) || "Deep Work Sprint",
      durationMinutes,
      mode: mode as "deep_work",
      taskId: typeof body.taskId === "string" ? sanitizeText(body.taskId, 60) : null,
    });
    return NextResponse.json({ item: session }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: toSafeErrorMessage(error, "Failed to save focus session.") }, { status: 400 });
  }
}
