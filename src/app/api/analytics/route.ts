import { NextRequest, NextResponse } from "next/server";
import { getAnalyticsSummary, listRecentActivity } from "@/lib/db";
import { checkRateLimit, rateLimitResponse, verifyApiAuth } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "analytics_read", 90, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  return NextResponse.json({
    summary: getAnalyticsSummary(),
    activity: listRecentActivity(25),
  });
}
