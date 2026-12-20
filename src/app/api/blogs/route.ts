import { NextResponse } from "next/server";
import { listBlogs } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const items = listBlogs();
  const totalViews = items.reduce((acc, b) => acc + b.views, 0);
  return NextResponse.json({ items, totalViews });
}
