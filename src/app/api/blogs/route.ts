import { NextResponse } from "next/server";
import { getBlogsPersistent } from "@/lib/cloud-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const items = await getBlogsPersistent();
  const totalViews = items.reduce((acc, b) => acc + b.views, 0);
  return NextResponse.json({ items, totalViews });
}
