import { NextRequest, NextResponse } from "next/server";
import {
  createApiKeyRecord,
  createDiskBackup,
  deleteResource,
  getSchemaVersion,
  listApiKeys,
  listAuditLogs,
  listChecklistStates,
  listDiskBackups,
  listFeatureFlags,
  listTrashedResources,
  restoreResource,
  revokeApiKey,
  rotateApiKey,
  setChecklistState,
  setFeatureFlag,
} from "@/lib/db";
import { getRecentStructuredLogs } from "@/lib/logger";
import { checkRateLimit, rateLimitResponse, toSafeErrorMessage, verifyApiAuth, verifySameOrigin } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = verifyApiAuth(request, { requiredRole: "owner" });
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "security_read", 90, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  return NextResponse.json({
    schemaVersion: getSchemaVersion(),
    apiKeys: listApiKeys(),
    auditLogs: listAuditLogs(40),
    featureFlags: listFeatureFlags(),
    trashedResources: listTrashedResources(),
    backups: listDiskBackups(),
    checklist: listChecklistStates(),
    structuredLogs: getRecentStructuredLogs(25),
  });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request, { requiredRole: "owner" });
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "security_write", 45, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = String(body.action ?? "");

    if (action === "create_api_key") {
      const name = String(body.name ?? "").trim();
      if (!name) return NextResponse.json({ error: "API key name is required." }, { status: 400 });
      const scopes = Array.isArray(body.scopes) ? body.scopes.map(String) : ["read", "write"];
      const created = createApiKeyRecord(name, scopes);
      return NextResponse.json(created, { status: 201 });
    }

    if (action === "revoke_api_key") {
      const ok = revokeApiKey(String(body.id ?? ""));
      return NextResponse.json({ revoked: ok });
    }

    if (action === "rotate_api_key") {
      const rotated = rotateApiKey(String(body.id ?? ""));
      if (!rotated) return NextResponse.json({ error: "API key not found." }, { status: 404 });
      return NextResponse.json(rotated);
    }

    if (action === "toggle_flag") {
      const updated = setFeatureFlag(String(body.key ?? ""), Boolean(body.enabled));
      if (!updated) return NextResponse.json({ error: "Feature flag not found." }, { status: 404 });
      return NextResponse.json({ flag: updated });
    }

    if (action === "restore_resource") {
      const item = restoreResource(String(body.id ?? ""));
      if (!item) return NextResponse.json({ error: "Trashed resource not found." }, { status: 404 });
      return NextResponse.json({ item });
    }

    if (action === "purge_resource") {
      const purged = deleteResource(String(body.id ?? ""), true);
      return NextResponse.json({ purged });
    }

    if (action === "create_backup") {
      const backup = createDiskBackup();
      return NextResponse.json({ backup }, { status: 201 });
    }

    if (action === "toggle_checklist") {
      const id = String(body.id ?? "");
      if (!id) return NextResponse.json({ error: "Checklist id required." }, { status: 400 });
      setChecklistState(id, Boolean(body.checked), typeof body.notes === "string" ? body.notes : "");
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown security operation." }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Security operation failed.") },
      { status: 400 }
    );
  }
}
