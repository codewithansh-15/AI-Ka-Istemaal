import { NextRequest, NextResponse } from "next/server";
import {
  createVaultEntry,
  deleteVaultEntry,
  getVaultStatus,
  initializeVault,
  listVaultEntries,
  lockVault,
  recordAuditLog,
  rotateVaultPassphrase,
  unlockVault,
} from "@/lib/db";
import {
  checkBruteForceLockout,
  checkRateLimit,
  clearAuthFailures,
  getClientIp,
  rateLimitResponse,
  recordAuthFailure,
  toSafeErrorMessage,
  verifyApiAuth,
  verifySameOrigin,
} from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = verifyApiAuth(request, { requiredRole: "owner" });
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "vault_read", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const status = getVaultStatus();
  const entries = listVaultEntries();
  return NextResponse.json({ status, ...entries });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request, { requiredRole: "owner" });
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "vault_write", 30, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const lockoutScope = `vault:${getClientIp(request)}`;

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = String(body.action ?? "");

    if (action === "init") {
      initializeVault(String(body.passphrase ?? ""));
      clearAuthFailures(lockoutScope);
      recordAuditLog("owner", "vault.initialized", "security", "Master Vault", "AES-256-GCM + scrypt initialized");
      return NextResponse.json({ status: getVaultStatus(), ...listVaultEntries() });
    }

    if (action === "unlock") {
      const lockState = checkBruteForceLockout(lockoutScope);
      if (lockState.locked) {
        recordAuditLog("owner", "vault.lockout_blocked", "security", "Master Vault", `Blocked for ${lockState.retryAfterSec}s`);
        return NextResponse.json(
          { error: `Too many failed attempts. Locked for ${lockState.retryAfterSec}s.` },
          { status: 429, headers: { "Retry-After": String(lockState.retryAfterSec) } }
        );
      }

      const ok = unlockVault(String(body.passphrase ?? ""));
      if (!ok) {
        const fail = recordAuthFailure(lockoutScope);
        recordAuditLog("owner", "vault.unlock_failed", "security", "Master Vault", `Attempt #${fail.failures}`);
        if (fail.locked) {
          return NextResponse.json(
            { error: `Incorrect passphrase. Brute-force lockout active for ${fail.retryAfterSec}s.` },
            { status: 429, headers: { "Retry-After": String(fail.retryAfterSec) } }
          );
        }
        return NextResponse.json(
          { error: `Incorrect master passphrase (${fail.failures}/5 before lockout).` },
          { status: 401 }
        );
      }
      clearAuthFailures(lockoutScope);
      recordAuditLog("owner", "vault.unlocked", "security", "Master Vault");
      return NextResponse.json({ status: getVaultStatus(), ...listVaultEntries() });
    }

    if (action === "rotate-passphrase") {
      rotateVaultPassphrase(String(body.currentPassphrase ?? ""), String(body.newPassphrase ?? ""));
      return NextResponse.json({ status: getVaultStatus(), ...listVaultEntries() });
    }

    if (action === "lock") {
      lockVault();
      recordAuditLog("owner", "vault.locked", "info", "Master Vault");
      return NextResponse.json({ status: getVaultStatus(), ...listVaultEntries() });
    }

    if (action === "create") {
      const label = String(body.label ?? "").trim();
      const secretValue = String(body.secretValue ?? "");
      if (!label || !secretValue) {
        return NextResponse.json({ error: "Label and secret value are required." }, { status: 400 });
      }
      const created = createVaultEntry({
        label,
        category: (typeof body.category === "string" ? body.category : "credential") as "credential",
        username: typeof body.username === "string" ? body.username : "",
        secretValue,
        notes: typeof body.notes === "string" ? body.notes : "",
        resourceId: typeof body.resourceId === "string" ? body.resourceId : null,
      });
      recordAuditLog("owner", "vault.entry_created", "security", label);
      return NextResponse.json({ item: created, status: getVaultStatus(), ...listVaultEntries() }, { status: 201 });
    }

    return NextResponse.json({ error: "Unknown vault action." }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Vault operation failed.") },
      { status: 400 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request, { requiredRole: "owner" });
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "vault_write", 30, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id") ?? "";
    if (!id) {
      return NextResponse.json({ error: "Vault entry id is required." }, { status: 400 });
    }
    const deleted = deleteVaultEntry(id);
    if (!deleted) {
      return NextResponse.json({ error: "Entry not found." }, { status: 404 });
    }
    recordAuditLog("owner", "vault.entry_deleted", "security", id);
    return NextResponse.json({ deleted: true, status: getVaultStatus(), ...listVaultEntries() });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Unable to delete vault entry.") },
      { status: 400 }
    );
  }
}
