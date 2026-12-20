import { NextRequest, NextResponse } from "next/server";
import { listGoals, listResources, listTasks } from "@/lib/db";
import { checkRateLimit, rateLimitResponse, verifyApiAuth } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "search_read", 90, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 120);

  const resources = listResources(q ? { q } : undefined).slice(0, 100);
  const tasks = listTasks()
    .filter(
      (t) =>
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q))
    )
    .slice(0, 100);
  const goals = listGoals()
    .filter((g) => !q || g.title.toLowerCase().includes(q) || g.category.toLowerCase().includes(q))
    .slice(0, 100);

  return NextResponse.json({ resources, tasks, goals });
}
