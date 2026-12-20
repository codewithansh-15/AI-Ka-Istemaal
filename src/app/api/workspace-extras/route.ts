import { NextRequest, NextResponse } from "next/server";
import {
  createBookmarkFolder,
  createProjectMilestone,
  listBookmarkFolders,
  listNotifications,
  listProjectMilestones,
  markNotificationRead,
  toggleProjectMilestone,
} from "@/lib/db";
import { checkRateLimit, rateLimitResponse, toSafeErrorMessage, verifyApiAuth, verifySameOrigin } from "@/lib/security";
import { sanitizeText } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "extras_read", 90, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId") ?? undefined;
  return NextResponse.json({
    milestones: listProjectMilestones(projectId),
    folders: listBookmarkFolders(),
    notifications: listNotifications(),
  });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "extras_write", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = String(body.action ?? "");

    if (action === "create_milestone") {
      const projectId = sanitizeText(body.projectId, 60);
      const title = sanitizeText(body.title, 160);
      if (!projectId || !title) return NextResponse.json({ error: "projectId and title required." }, { status: 400 });
      const item = createProjectMilestone({
        projectId,
        title,
        dueDate: typeof body.dueDate === "string" ? body.dueDate : null,
      });
      return NextResponse.json({ item }, { status: 201 });
    }

    if (action === "toggle_milestone") {
      const ok = toggleProjectMilestone(String(body.id ?? ""), Boolean(body.completed));
      return NextResponse.json({ ok });
    }

    if (action === "create_folder") {
      const name = sanitizeText(body.name, 60);
      if (!name) return NextResponse.json({ error: "Folder name required." }, { status: 400 });
      const item = createBookmarkFolder(
        name,
        typeof body.color === "string" && /^#[0-9A-Fa-f]{6}$/.test(body.color) ? body.color : "#A855F7"
      );
      return NextResponse.json({ item }, { status: 201 });
    }

    if (action === "read_notification") {
      const ok = markNotificationRead(String(body.id ?? ""));
      return NextResponse.json({ ok });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Operation failed.") },
      { status: 400 }
    );
  }
}
