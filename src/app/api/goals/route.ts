import { NextRequest, NextResponse } from "next/server";
import { createGoal, deleteGoal, listGoals, updateGoal } from "@/lib/db";
import { checkRateLimit, rateLimitResponse, toSafeErrorMessage, verifyApiAuth, verifySameOrigin } from "@/lib/security";
import { pickAllowedGoalPatch, sanitizeText } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "goals_read", 120, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  return NextResponse.json({ items: listGoals() });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "goals_write", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const title = sanitizeText(body.title, 160);
    if (!title) {
      return NextResponse.json({ error: "Goal title is required." }, { status: 400 });
    }
    const targetValue = Number.isFinite(Number(body.targetValue))
      ? Math.max(1, Math.min(1_000_000, Number(body.targetValue)))
      : 100;
    const currentValue = Number.isFinite(Number(body.currentValue))
      ? Math.max(0, Math.min(1_000_000, Number(body.currentValue)))
      : 0;

    const item = createGoal({
      title,
      category: sanitizeText(body.category, 60) || "Personal",
      targetValue,
      currentValue,
      unit: sanitizeText(body.unit, 20) || "%",
      deadline: typeof body.deadline === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.deadline) ? body.deadline : null,
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: toSafeErrorMessage(error, "Failed to create goal.") }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "goals_write", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = sanitizeText(body.id, 60);
    if (!id) {
      return NextResponse.json({ error: "Goal id is required." }, { status: 400 });
    }
    const patch = pickAllowedGoalPatch(body);
    const updated = updateGoal(id, patch);
    if (!updated) {
      return NextResponse.json({ error: "Goal not found." }, { status: 404 });
    }
    return NextResponse.json({ item: updated });
  } catch (error) {
    return NextResponse.json({ error: toSafeErrorMessage(error, "Failed to update goal.") }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "goals_write", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const { searchParams } = new URL(request.url);
  const id = sanitizeText(searchParams.get("id") ?? "", 60);
  if (!id) {
    return NextResponse.json({ error: "Goal id is required." }, { status: 400 });
  }
  const deleted = deleteGoal(id);
  if (!deleted) {
    return NextResponse.json({ error: "Goal not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
