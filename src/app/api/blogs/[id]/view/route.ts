import { NextRequest, NextResponse } from "next/server";
import { incrementBlogViewsPersistent } from "@/lib/cloud-store";
import { checkRateLimit } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!id || id.length > 64) {
    return NextResponse.json({ error: "Invalid blog id" }, { status: 400 });
  }
  const rl = checkRateLimit(request, "blog-view", 10, 60_000, id);
  if (!rl.allowed) {
    return NextResponse.json({ ok: true, throttled: true });
  }
  const updated = await incrementBlogViewsPersistent(id);
  if (!updated) {
    return NextResponse.json({ error: "Blog not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, id: updated.id, views: updated.views });
}
