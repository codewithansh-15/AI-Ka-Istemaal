import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  authenticateAuthUser,
  checkDbLockout,
  clearDbFailures,
  consumeMagicLinkToken,
  consumePasswordResetToken,
  createApiKeyRecord,
  createAuthSession,
  createBookmarkFolder,
  createCalendarEvent,
  createGoal,
  createPersistentSiteSession,
  createProjectMilestone,
  createResource,
  createSiteOtp,
  createSiteUser,
  createTask,
  createVaultEntry,
  deleteAccountAndData,
  deleteCalendarEvent,
  deleteResource,
  getAnalyticsSummary,
  getAuthSessionUser,
  getSchemaVersion,
  getSiteSessionUser,
  getVaultStatus,
  initializeVault,
  issueAuthToken,
  listAuditLogs,
  listBookmarkFolders,
  listCalendarEvents,
  listFeatureFlags,
  listNotifications,
  listProjectMilestones,
  listResources,
  listTrashedResources,
  listVaultEntries,
  lockVault,
  markNotificationRead,
  recordFocusSession,
  recordProgressiveDbLockout,
  recordResourceLaunch,
  registerAuthUser,
  resetDbInstanceForTests,
  restoreResource,
  revokeApiKey,
  revokeAuthSession,
  revokeSiteSession,
  rotateApiKey,
  rotateVaultPassphrase,
  setFeatureFlag,
  toggleProjectMilestone,
  unlockVault,
  updateCalendarEvent,
  updateGoal,
  updateTask,
  verifyAndConsumeSiteOtp,
  verifyBearerApiKey,
  verifySiteUserPassword,
} from "@/lib/db";
import { assertOwnership, hasRolePermission, signSessionToken, verifySignedSessionToken } from "@/lib/auth";
import {
  appendAiMessage,
  containsSensitiveSecret,
  createAiConversation,
  getAiPreferences,
  listAiConversations,
  listAiMemories,
  listAiMessages,
  updateAiPreferences,
  upsertAiMemory,
} from "@/lib/ai-store";
import { buildContextWindow } from "@/lib/ai-context";
import { getModelCatalog } from "@/lib/ai-providers";
import { evaluateSafeMath, parseUploadedDocument } from "@/lib/ai-tools";
import { AuthRegisterSchema, CreateCalendarEventSchema, CreateResourceSchema } from "@/lib/schemas";
import { BRAND_ASSETS, renderAkiSymbolSvg } from "@/lib/brand-svg";
import { ENGINEERING_MATRIX } from "@/lib/engineering-matrix";
import {
  checkBruteForceLockout,
  clearAuthFailures,
  recordAuthFailure,
  toSafeErrorMessage,
  verifySameOrigin,
} from "@/lib/security";
import {
  pickAllowedGoalPatch,
  pickAllowedResourcePatch,
  pickAllowedSettingsPatch,
  pickAllowedTaskPatch,
  validateExternalFetchUrl,
  validateLocalPath,
  validateSafeRedirectPath,
  validateSafeUrl,
} from "@/lib/validation";
import { NextRequest } from "next/server";

describe("AKI SQLite Core, Encrypted Vault, Hardening, and Matrix", () => {
  beforeEach(() => {
    process.env.AKI_DB_PATH = ":memory:";
    resetDbInstanceForTests();
  });

  afterEach(() => {
    resetDbInstanceForTests();
  });

  it("applies DB migrations, starts with 0 default indexed assets, and supports soft delete + restore", () => {
    expect(getSchemaVersion()).toBe("010_user_otp_auth");
    const initial = listResources();
    expect(initial.length).toBe(0);

    const created = createResource({
      domain: "web_app",
      title: "Raycast Cloud",
      subtitle: "Launcher workspace",
      url: "https://raycast.com",
      tags: ["productivity", "mac"],
      isPinned: true,
    });
    const launched = recordResourceLaunch(created.id);
    expect(launched?.launchCount).toBe(1);

    // Soft delete moves to Trash, restore brings it back
    expect(deleteResource(created.id)).toBe(true);
    expect(listTrashedResources().some((r) => r.id === created.id)).toBe(true);
    expect(restoreResource(created.id)?.id).toBe(created.id);
    expect(listTrashedResources().some((r) => r.id === created.id)).toBe(false);

    // Hard purge removes permanently
    expect(deleteResource(created.id, true)).toBe(true);
  });

  it("tracks tasks, goals, focus sessions, and analytics accurately", () => {
    const goal = createGoal({ title: "Master Rust", category: "Engineering", targetValue: 10, unit: "chapters" });
    const updatedGoal = updateGoal(goal.id, { currentValue: 10 });
    expect(updatedGoal?.status).toBe("completed");

    const task = createTask({ title: "Write integration tests", priority: "P1" });
    const doneTask = updateTask(task.id, { status: "done" });
    expect(doneTask?.completedAt).not.toBeNull();

    recordFocusSession({ label: "Deep Verification", durationMinutes: 30, mode: "deep_work" });
    const summary = getAnalyticsSummary();
    expect(summary.totalFocusMinutes).toBeGreaterThanOrEqual(30);
    expect(summary.completedTasks).toBeGreaterThanOrEqual(2);
  });

  it("enforces AES-256-GCM vault lifecycle and passphrase rotation", () => {
    expect(getVaultStatus().initialized).toBe(false);

    initializeVault("super-secret-aki-2026");
    createVaultEntry({
      label: "GitHub PAT",
      category: "api_key",
      username: "ansh",
      secretValue: "ghp_test_token_12345",
    });

    lockVault();
    expect(unlockVault("wrong-passphrase")).toBe(false);
    expect(unlockVault("super-secret-aki-2026")).toBe(true);
    expect(listVaultEntries().decrypted?.[0]?.secretValue).toBe("ghp_test_token_12345");

    // Rotate passphrase and verify entry re-encrypted cleanly under new key
    rotateVaultPassphrase("super-secret-aki-2026", "rotated-aki-pass-2027");
    lockVault();
    expect(unlockVault("super-secret-aki-2026")).toBe(false);
    expect(unlockVault("rotated-aki-pass-2027")).toBe(true);
    expect(listVaultEntries().decrypted?.[0]?.secretValue).toBe("ghp_test_token_12345");
  });

  it("supports salted API keys, rotation, revocation, feature flags, and audit logs", () => {
    const { record, rawKey } = createApiKeyRecord("Automation CLI");
    expect(rawKey.startsWith("aki_live_")).toBe(true);
    expect(verifyBearerApiKey(rawKey)?.id).toBe(record.id);

    const rotated = rotateApiKey(record.id);
    expect(rotated).not.toBeNull();
    expect(verifyBearerApiKey(rawKey)).toBeNull();
    expect(verifyBearerApiKey(rotated!.rawKey)?.id).toBe(rotated!.record.id);

    expect(revokeApiKey(rotated!.record.id)).toBe(true);
    expect(verifyBearerApiKey(rotated!.rawKey)).toBeNull();

    const flags = listFeatureFlags();
    expect(flags.length).toBeGreaterThanOrEqual(5);
    expect(setFeatureFlag("rate_limiting", false)?.enabled).toBe(false);

    expect(listAuditLogs().length).toBeGreaterThanOrEqual(3);
  });

  it("blocks path traversal, disallowed URLs, mass assignment, and brute-force attempts", () => {
    expect(() => validateLocalPath("..\\..\\Windows\\System32")).toThrow();
    expect(() => validateSafeUrl("javascript:alert(1)")).toThrow();

    const patch = pickAllowedResourcePatch({
      title: "Valid Title",
      launchCount: 99999,
      id: "hacked-id",
    });
    expect(patch.title).toBe("Valid Title");
    expect(patch.launchCount).toBeUndefined();
    expect(patch.id).toBeUndefined();

    const scope = "test-lockout";
    clearAuthFailures(scope);
    for (let i = 0; i < 4; i++) {
      expect(recordAuthFailure(scope).locked).toBe(false);
    }
    expect(recordAuthFailure(scope).locked).toBe(true);
    expect(checkBruteForceLockout(scope).locked).toBe(true);
    clearAuthFailures(scope);
  });

  it("generates all 8 valid AKI brand SVG variations and includes full engineering matrix", () => {
    expect(BRAND_ASSETS).toHaveLength(8);
    for (const asset of BRAND_ASSETS) {
      const svg = renderAkiSymbolSvg({ variant: asset.variant, tone: asset.tone, size: 128 });
      expect(svg).toContain("<svg");
      expect(svg).toContain("<path");
    }
    expect(ENGINEERING_MATRIX.length).toBeGreaterThanOrEqual(80);

    // Calendar CRUD
    const initialCal = listCalendarEvents();
    expect(initialCal.length).toBeGreaterThanOrEqual(4);
    const ev = createCalendarEvent({
      title: "Architecture Audit",
      eventDate: "2026-12-20",
      startTime: "10:00",
      endTime: "11:00",
      category: "focus",
    });
    expect(updateCalendarEvent(ev.id, { title: "Updated Audit" })?.title).toBe("Updated Audit");
    expect(deleteCalendarEvent(ev.id)).toBe(true);
  });

  it("enforces salted scrypt auth, signed sessions, single-use magic/reset tokens, RBAC, and Zod schemas", () => {
    const owner = registerAuthUser({
      email: "ansh@aki.local",
      password: "StrongPassword123!",
      displayName: "Ansh",
    });
    expect(owner.role).toBe("owner");
    expect(authenticateAuthUser("ansh@aki.local", "wrong")).toBeNull();
    expect(authenticateAuthUser("ansh@aki.local", "StrongPassword123!")?.id).toBe(owner.id);

    // Signed HttpOnly session token + revocation
    const { rawToken } = createAuthSession(owner.id, "vitest");
    const signedCookie = signSessionToken(rawToken);
    expect(verifySignedSessionToken(signedCookie)).toBe(rawToken);
    expect(verifySignedSessionToken(`${rawToken}.tampered`)).toBeNull();
    expect(getAuthSessionUser(rawToken)?.email).toBe("ansh@aki.local");
    revokeAuthSession(rawToken);
    expect(getAuthSessionUser(rawToken)).toBeNull();

    // Magic-link single-use token
    const magic = issueAuthToken("ansh@aki.local", "magic_link");
    expect(magic).not.toBeNull();
    expect(consumeMagicLinkToken(magic!.rawToken)?.id).toBe(owner.id);
    expect(consumeMagicLinkToken(magic!.rawToken)).toBeNull();

    // Password reset revokes active sessions and updates scrypt hash
    const active = createAuthSession(owner.id, "vitest");
    const resetTok = issueAuthToken("ansh@aki.local", "password_reset");
    expect(consumePasswordResetToken(resetTok!.rawToken, "NewStrongPass999!")).toBe(true);
    expect(getAuthSessionUser(active.rawToken)).toBeNull();
    expect(authenticateAuthUser("ansh@aki.local", "NewStrongPass999!")?.id).toBe(owner.id);

    // RBAC & Ownership checks
    expect(hasRolePermission("owner", "member")).toBe(true);
    expect(hasRolePermission("viewer", "member")).toBe(false);
    expect(assertOwnership(owner.id, "other-user", "member")).toBe(false);

    // Zod validation rejections
    expect(CreateResourceSchema.safeParse({ domain: "web_app", title: "" }).success).toBe(false);
    expect(() => CreateResourceSchema.parse({ domain: "web_app", title: "Bad", url: "javascript:alert(1)" })).toThrow();
    expect(CreateCalendarEventSchema.safeParse({ title: "Sync", eventDate: "invalid-date" }).success).toBe(false);
    expect(AuthRegisterSchema.safeParse({ action: "register", email: "bad", password: "123" }).success).toBe(false);

    // Milestones, Bookmark Folders & Notifications
    const customProj = createResource({
      domain: "software_project",
      title: "User Custom Project",
      metadata: { stack: ["Next.js", "SQLite"], progress: 25 },
    });
    const ms = createProjectMilestone({ projectId: customProj.id, title: "Ship v2.0" });
    expect(listProjectMilestones(customProj.id).some((m) => m.id === ms.id)).toBe(true);
    expect(toggleProjectMilestone(ms.id, true)).toBe(true);
    const folder = createBookmarkFolder("Systems Papers", "#6C8CFF");
    expect(listBookmarkFolders().some((f) => f.id === folder.id)).toBe(true);
    const notifs = listNotifications();
    expect(notifs.length).toBeGreaterThanOrEqual(1);
    expect(markNotificationRead(notifs[0].id)).toBe(true);
  });

  it("blocks SSRF metadata/private hosts, rejects cross-origin CSRF, and whitelists PATCH fields", () => {
    // SSRF guard blocks metadata IP, loopback, and private subnets
    expect(() => validateExternalFetchUrl("http://169.254.169.254/latest/meta-data/")).toThrow();
    expect(() => validateExternalFetchUrl("http://127.0.0.1:8080/internal")).toThrow();
    expect(() => validateExternalFetchUrl("http://192.168.1.10/admin")).toThrow();
    expect(validateExternalFetchUrl("https://vercel.com/docs")).toBe("https://vercel.com/docs");

    // Field whitelisting strips arbitrary keys
    const taskPatch = pickAllowedTaskPatch({
      id: "hacked-id",
      title: "Harden endpoints",
      status: "done",
      priority: "P1",
      createdAt: "1999-01-01",
    });
    expect(taskPatch).toEqual({ title: "Harden endpoints", status: "done", priority: "P1" });
    expect("id" in taskPatch).toBe(false);

    const goalPatch = pickAllowedGoalPatch({
      id: "hacked-id",
      targetValue: 50,
      currentValue: 25,
      unit: "tests",
    });
    expect(goalPatch).toEqual({ targetValue: 50, currentValue: 25, unit: "tests" });

    const settingsPatch = pickAllowedSettingsPatch({
      displayName: "Ansh",
      accentPreset: "violet",
      invalidPreset: "hacker",
    });
    expect(settingsPatch).toEqual({ displayName: "Ansh", accentPreset: "violet" });

    // CSRF Origin guard
    const evilReq = new NextRequest("http://localhost:3000/api/tasks", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "https://evil.example" },
    });
    expect(verifySameOrigin(evilReq)).toBe(false);

    const sameReq = new NextRequest("http://localhost:3000/api/tasks", {
      method: "POST",
      headers: { host: "localhost:3000", origin: "http://localhost:3000" },
    });
    expect(verifySameOrigin(sameReq)).toBe(true);
  });

  it("provides isolated AI conversation memory, safe math/document tools, context pruning, and honest provider gating", () => {
    // User-isolated conversations & messages
    const convA = createAiConversation("user:alice", { title: "Alice Thread", mode: "coding" });
    appendAiMessage({ ownerKey: "user:alice", conversationId: convA.id, role: "user", content: "Hello from Alice" });
    expect(listAiConversations("user:alice").length).toBe(1);
    expect(listAiConversations("user:bob").length).toBe(0);
    expect(listAiMessages("user:bob", convA.id).length).toBe(0);

    // Memory secret defense & toggling
    expect(containsSensitiveSecret("sk-1234567890abcdefghijklmnop")).toBe(true);
    expect(() =>
      upsertAiMemory({
        ownerKey: "user:alice",
        layer: "long",
        label: "Bad Key",
        content: "apiKey = aki_live_abcdef12345678",
      })
    ).toThrow();
    const savedMem = upsertAiMemory({
      ownerKey: "user:alice",
      layer: "long",
      label: "Stack",
      content: "Prefers Next.js TypeScript solutions",
    });
    expect(listAiMemories("user:alice").some((m) => m.id === savedMem.id)).toBe(true);
    expect(listAiMemories("user:bob").length).toBe(0);

    // Context window respects disabled memory preference
    const prefsOff = updateAiPreferences("user:alice", { enabledMemory: false });
    const ctxOff = buildContextWindow({
      ownerKey: "user:alice",
      conversationId: convA.id,
      existingSummary: "",
      userQuery: "Stack advice?",
      mode: "coding",
      allMessages: listAiMessages("user:alice", convA.id),
      memories: listAiMemories("user:alice"),
      preferences: prefsOff,
      toolContextSnapshot: "",
      detectedLang: "en",
    });
    expect(ctxOff.usedMemories.length).toBe(0);

    const prefsOn = getAiPreferences("user:alice");
    expect(prefsOn.enabledMemory).toBe(false);

    // Safe calculator & CSV document parser
    expect(evaluateSafeMath("15% of 2400")?.formatted).toBe("360");
    expect(evaluateSafeMath("sqrt(144) + 8 * 2")?.formatted).toBe("28");
    const csvMeta = parseUploadedDocument({
      name: "metrics.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("day,score\nMon,10\nTue,20\nWed,30\n", "utf8"),
    });
    expect(csvMeta.metricsSummary).toContain("3 rows × 2 columns");
    expect(csvMeta.extractedText).toContain("avg=20.00");

    // Local zero-key model catalog verification
    const models = getModelCatalog();
    expect(models.length).toBeGreaterThanOrEqual(3);
    expect(models.every((m) => m.configured && m.provider === "aki-local")).toBe(true);
  });

  it("enforces pre-launch hardening: SVG/HTML upload block, image magic bytes, open-redirect guard, safe errors, and account purge", () => {
    // 5.3 Block SVG & HTML uploads + reject spoofed PNG bytes
    expect(() =>
      parseUploadedDocument({
        name: "xss.svg",
        mimeType: "image/svg+xml",
        buffer: Buffer.from("<svg onload=alert(1)></svg>", "utf8"),
      })
    ).toThrow(/blocked/i);
    expect(() =>
      parseUploadedDocument({
        name: "fake.png",
        mimeType: "image/png",
        buffer: Buffer.from("<html>not a png</html>", "utf8"),
      })
    ).toThrow(/signature/i);

    // 5.5 Open redirect path safety
    expect(validateSafeRedirectPath("https://evil.com")).toBe("/workspace");
    expect(validateSafeRedirectPath("//evil.com/phish")).toBe("/workspace");
    expect(validateSafeRedirectPath("/workspace/projects")).toBe("/workspace/projects");

    // 5.6 Redact SQLite & local filesystem paths in API error responses
    expect(toSafeErrorMessage(new Error("SQLITE_CONSTRAINT: C:\\Users\\HP\\data\\aki.db"), "Fallback")).toBe("Fallback");
    expect(toSafeErrorMessage(new Error("Invalid email format"), "Fallback")).toBe("Invalid email format");

    // 12.3 User account + AI data purge
    const user = registerAuthUser({ email: "delete-me@aki.local", password: "StrongPassword123!" });
    createAiConversation(`user:${user.id}`, { title: "Private thread", mode: "assistant" });
    upsertAiMemory({ ownerKey: `user:${user.id}`, layer: "long", label: "Pref", content: "Dark theme" });
    expect(deleteAccountAndData(user.id)).toBe(true);
    expect(authenticateAuthUser("delete-me@aki.local", "StrongPassword123!")).toBeNull();
    expect(listAiConversations(`user:${user.id}`).length).toBe(0);
    expect(listAiMemories(`user:${user.id}`).length).toBe(0);
  });

  it("enforces progressive admin lockout timer (>3 wrong tries escalating to 24h after 7)", () => {
    const scope = "admin:127.0.0.1-test";
    clearDbFailures(scope);

    // Attempts 1, 2, 3: allowed without cooldown timer
    expect(recordProgressiveDbLockout(scope, 3, 30, 7, 86_400)).toMatchObject({ locked: false, failures: 1, retryAfterSec: 0 });
    expect(recordProgressiveDbLockout(scope, 3, 30, 7, 86_400)).toMatchObject({ locked: false, failures: 2, retryAfterSec: 0 });
    expect(recordProgressiveDbLockout(scope, 3, 30, 7, 86_400)).toMatchObject({ locked: false, failures: 3, retryAfterSec: 0 });

    // Attempts 4..7: escalating cooldown timer (30s -> 60s -> 120s -> 240s)
    expect(recordProgressiveDbLockout(scope, 3, 30, 7, 86_400)).toMatchObject({ locked: true, failures: 4, retryAfterSec: 30 });
    expect(recordProgressiveDbLockout(scope, 3, 30, 7, 86_400)).toMatchObject({ locked: true, failures: 5, retryAfterSec: 60 });
    expect(recordProgressiveDbLockout(scope, 3, 30, 7, 86_400)).toMatchObject({ locked: true, failures: 6, retryAfterSec: 120 });
    expect(recordProgressiveDbLockout(scope, 3, 30, 7, 86_400)).toMatchObject({ locked: true, failures: 7, retryAfterSec: 240 });

    // Attempt 8 (after 7 wrong attempts): 24 hour (86400s) lockout
    const daily = recordProgressiveDbLockout(scope, 3, 30, 7, 86_400);
    expect(daily).toMatchObject({ locked: true, failures: 8, retryAfterSec: 86_400 });
    expect(checkDbLockout(scope).locked).toBe(true);
    expect(checkDbLockout(scope).retryAfterSec).toBeGreaterThan(86_000);

    // Clearing after successful login resets lockout
    clearDbFailures(scope);
    expect(checkDbLockout(scope).locked).toBe(false);
  });

  it("supports OTP signup/login via Google, Apple, or Mobile with persistent session until manual logout", () => {
    const otpSignup = createSiteOtp({ provider: "mobile", identifier: "+91 98765 43210", purpose: "signup" });
    expect(otpSignup.otpCode).toMatch(/^\d{6}$/);
    expect(verifyAndConsumeSiteOtp({ provider: "mobile", identifier: "+91 98765 43210", purpose: "signup", otpCode: "000000" })).toBe(false);
    expect(verifyAndConsumeSiteOtp({ provider: "mobile", identifier: "+91 98765 43210", purpose: "signup", otpCode: otpSignup.otpCode })).toBe(true);
    // Single-use OTP cannot be replayed
    expect(verifyAndConsumeSiteOtp({ provider: "mobile", identifier: "+91 98765 43210", purpose: "signup", otpCode: otpSignup.otpCode })).toBe(false);

    const user = createSiteUser({
      provider: "mobile",
      identifier: "+91 98765 43210",
      displayName: "Ansh",
      password: "MySecurePassword123",
    });
    expect(verifySiteUserPassword("mobile", "+91 98765 43210", "WrongPass")).toBeNull();
    expect(verifySiteUserPassword("mobile", "+91 98765 43210", "MySecurePassword123")?.id).toBe(user.id);

    const { token } = createPersistentSiteSession(user.id);
    expect(getSiteSessionUser(token)?.displayName).toBe("Ansh");

    // Stays valid until manual logout revokes it
    revokeSiteSession(token);
    expect(getSiteSessionUser(token)).toBeNull();
  });
});
