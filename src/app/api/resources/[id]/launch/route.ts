import { spawn } from "node:child_process";
import { NextRequest, NextResponse } from "next/server";
import { getResourceById, getWorkspaceSettings, recordAuditLog, recordResourceLaunch } from "@/lib/db";
import { checkRateLimit, rateLimitResponse, verifyApiAuth, verifySameOrigin } from "@/lib/security";
import { isExistingSafeDirectory } from "@/lib/validation";

const SAFE_URI_PROTOCOLS = ["https:", "http:", "vscode:", "steam:", "discord:", "obsidian:", "notion:"];

function isSafeUri(uri: string): boolean {
  if (!uri) return false;
  if (uri.startsWith("/") && !uri.startsWith("//")) return true;
  try {
    const parsed = new URL(uri);
    return SAFE_URI_PROTOCOLS.includes(parsed.protocol);
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "launch", 90, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const { id } = await context.params;
  const existing = getResourceById(id);
  if (!existing) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  let body: { mode?: "web" | "uri" | "folder" } = {};
  try {
    body = (await request.json()) as { mode?: "web" | "uri" | "folder" };
  } catch {
    // empty body is fine
  }

  const updated = recordResourceLaunch(id)!;
  const settings = getWorkspaceSettings();

  if (body.mode === "folder" && existing.localPath) {
    if (!settings.localLauncherEnabled) {
      return NextResponse.json({
        item: updated,
        launched: false,
        message: "Local folder launcher is disabled in Settings.",
      });
    }
    const dirCheck = isExistingSafeDirectory(existing.localPath);
    if (!dirCheck.ok || !dirCheck.resolved) {
      recordAuditLog("owner", "launcher.blocked", "warn", existing.title, dirCheck.reason ?? "Unsafe path");
      return NextResponse.json({
        item: updated,
        launched: false,
        message: dirCheck.reason ?? "Invalid directory path.",
      });
    }
    if (process.platform === "win32") {
      const child = spawn("explorer.exe", [dirCheck.resolved], { detached: true, stdio: "ignore" });
      child.unref();
    }
    return NextResponse.json({
      item: updated,
      launched: true,
      mode: "folder",
      message: `Opened ${dirCheck.resolved}`,
    });
  }

  const targetUri =
    body.mode === "uri" && existing.launchUri
      ? existing.launchUri
      : existing.url || existing.launchUri;

  return NextResponse.json({
    item: updated,
    launched: true,
    launchUrl: isSafeUri(targetUri) ? targetUri : null,
  });
}
