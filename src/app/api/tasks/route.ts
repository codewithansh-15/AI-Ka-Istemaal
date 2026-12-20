import { NextRequest, NextResponse } from "next/server";
import { createTask, deleteTask, listTasks, updateTask } from "@/lib/db";
import { checkRateLimit, rateLimitResponse, toSafeErrorMessage, verifyApiAuth, verifySameOrigin } from "@/lib/security";
import {
  ALLOWED_TASK_PRIORITIES,
  ALLOWED_TASK_STATUSES,
  pickAllowedTaskPatch,
  sanitizeText,
} from "@/lib/validation";

export async function GET(request: NextRequest) {
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "tasks_read", 120, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  return NextResponse.json({ items: listTasks() });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "tasks_write", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const title = sanitizeText(body.title, 180);
    if (!title) {
      return NextResponse.json({ error: "Task title is required." }, { status: 400 });
    }
    const status =
      typeof body.status === "string" && ALLOWED_TASK_STATUSES.has(body.status) ? body.status : "inbox";
    const priority =
      typeof body.priority === "string" && ALLOWED_TASK_PRIORITIES.has(body.priority) ? body.priority : "P2";

    const item = createTask({
      title,
      description: sanitizeText(body.description, 1200),
      status: status as "inbox",
      priority: priority as "P2",
      dueDate: typeof body.dueDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate) ? body.dueDate : null,
      goalId: typeof body.goalId === "string" && body.goalId ? sanitizeText(body.goalId, 60) : null,
      resourceId: typeof body.resourceId === "string" && body.resourceId ? sanitizeText(body.resourceId, 60) : null,
      tags: Array.isArray(body.tags) ? body.tags.slice(0, 12).map((t) => sanitizeText(t, 40)).filter(Boolean) : [],
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: toSafeErrorMessage(error, "Failed to create task.") }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "tasks_write", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = sanitizeText(body.id, 60);
    if (!id) {
      return NextResponse.json({ error: "Task id is required." }, { status: 400 });
    }
    const patch = pickAllowedTaskPatch(body);
    const updated = updateTask(id, patch);
    if (!updated) {
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    }
    return NextResponse.json({ item: updated });
  } catch (error) {
    return NextResponse.json({ error: toSafeErrorMessage(error, "Failed to update task.") }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "tasks_write", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const { searchParams } = new URL(request.url);
  const id = sanitizeText(searchParams.get("id") ?? "", 60);
  if (!id) {
    return NextResponse.json({ error: "Task id is required." }, { status: 400 });
  }
  const deleted = deleteTask(id);
  if (!deleted) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
