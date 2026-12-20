import { NextRequest, NextResponse } from "next/server";
import { getWorkspaceSettings, updateWorkspaceSettings } from "@/lib/db";
import { checkRateLimit, rateLimitResponse, toSafeErrorMessage, verifyApiAuth, verifySameOrigin } from "@/lib/security";
import { pickAllowedSettingsPatch } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "settings_read", 90, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  return NextResponse.json({ settings: getWorkspaceSettings() });
}

export async function PATCH(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request, { requiredRole: "owner" });
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "settings_write", 30, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const allowedPatch = pickAllowedSettingsPatch(body);
    const settings = updateWorkspaceSettings(allowedPatch);
    return NextResponse.json({ settings });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Failed to update settings.") },
      { status: 400 }
    );
  }
}
