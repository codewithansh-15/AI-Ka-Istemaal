import { NextRequest, NextResponse } from "next/server";
import { exportWorkspaceSnapshot, listGoals, listResources, listTasks } from "@/lib/db";
import { checkRateLimit, rateLimitResponse, verifyApiAuth, verifySameOrigin } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = verifyApiAuth(request, { requiredRole: "owner" });
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "export_read", 20, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const snapshot = exportWorkspaceSnapshot();
  return new NextResponse(JSON.stringify(snapshot, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="aki-workspace-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "export_search", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 120);
  return NextResponse.json({
    resources: listResources({ q }),
    tasks: listTasks().filter((t) => !q || t.title.toLowerCase().includes(q)),
    goals: listGoals().filter((g) => !q || g.title.toLowerCase().includes(q)),
  });
}
