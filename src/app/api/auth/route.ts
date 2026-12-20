import { NextRequest, NextResponse } from "next/server";
import {
  attachSessionCookie,
  clearSessionCookie,
  SESSION_COOKIE_NAME,
  verifySignedSessionToken,
} from "@/lib/auth";
import {
  authenticateAuthUser,
  consumeMagicLinkToken,
  consumePasswordResetToken,
  createAuthSession,
  deleteAccountAndData,
  getAuthSessionUser,
  issueAuthToken,
  recordAuditLog,
  registerAuthUser,
  revokeAuthSession,
} from "@/lib/db";
import { getEnvConfig } from "@/lib/env";
import {
  AuthLoginSchema,
  AuthMagicVerifySchema,
  AuthPasswordResetSchema,
  AuthRegisterSchema,
  AuthTokenRequestSchema,
} from "@/lib/schemas";
import {
  checkBruteForceLockout,
  checkRateLimit,
  clearAuthFailures,
  getClientIp,
  rateLimitResponse,
  recordAuthFailure,
  toSafeErrorMessage,
  verifySameOrigin,
} from "@/lib/security";

export async function GET(request: NextRequest) {
  const cookieVal = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const rawToken = cookieVal ? verifySignedSessionToken(cookieVal) : null;
  const user = rawToken ? getAuthSessionUser(rawToken) : null;
  const env = getEnvConfig();

  return NextResponse.json({
    authenticated: Boolean(user),
    user,
    supabaseConfigured: env.supabaseConfigured,
  });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const rl = checkRateLimit(request, "auth", 30, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const ip = getClientIp(request);

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = String(body.action ?? "");

    if (action === "logout") {
      const cookieVal = request.cookies.get(SESSION_COOKIE_NAME)?.value;
      const rawToken = cookieVal ? verifySignedSessionToken(cookieVal) : null;
      if (rawToken) revokeAuthSession(rawToken);
      const res = NextResponse.json({ authenticated: false, user: null });
      clearSessionCookie(res, request);
      return res;
    }

    if (action === "register") {
      const parsed = AuthRegisterSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
      }
      const user = registerAuthUser(parsed.data);
      const { rawToken } = createAuthSession(user.id, request.headers.get("user-agent") ?? "");
      const res = NextResponse.json({ authenticated: true, user }, { status: 201 });
      attachSessionCookie(res, rawToken, request);
      return res;
    }

    if (action === "login") {
      const parsed = AuthLoginSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid credentials." }, { status: 400 });
      }

      const scope = `auth:${ip}:${parsed.data.email.toLowerCase()}`;
      const lockState = checkBruteForceLockout(scope);
      if (lockState.locked) {
        return NextResponse.json(
          { error: `Too many failed login attempts. Try again in ${lockState.retryAfterSec}s.` },
          { status: 429, headers: { "Retry-After": String(lockState.retryAfterSec) } }
        );
      }

      const user = authenticateAuthUser(parsed.data.email, parsed.data.password);
      if (!user) {
        const fail = recordAuthFailure(scope);
        recordAuditLog(parsed.data.email, "auth.login_failed", "security", scope, `Attempt #${fail.failures}`);
        return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
      }

      clearAuthFailures(scope);
      const { rawToken } = createAuthSession(user.id, request.headers.get("user-agent") ?? "");
      recordAuditLog(user.email, "auth.login_succeeded", "security", user.id);
      const res = NextResponse.json({ authenticated: true, user });
      attachSessionCookie(res, rawToken, request);
      return res;
    }

    if (action === "request_magic_link" || action === "request_password_reset") {
      const parsed = AuthTokenRequestSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid email." }, { status: 400 });
      }
      const emailRl = checkRateLimit(request, "auth_token_request", 5, 15 * 60_000, parsed.data.email.toLowerCase());
      if (!emailRl.allowed) return rateLimitResponse(emailRl.retryAfterSec);

      const kind = action === "request_magic_link" ? "magic_link" : "password_reset";
      const issued = issueAuthToken(parsed.data.email, kind);
      const allowPreview =
        process.env.NODE_ENV !== "production" || process.env.AKI_ALLOW_LOCAL_TOKEN_PREVIEW === "true";
      // Never leak single-use tokens in production responses (Audit 2.3)
      return NextResponse.json({
        sent: true,
        message: "If an account exists for that email, a single-use 15-minute token has been generated.",
        localPreviewToken: allowPreview ? issued?.rawToken ?? null : null,
      });
    }

    if (action === "verify_magic_link") {
      const parsed = AuthMagicVerifySchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid magic link token." }, { status: 400 });
      }
      const verifyScope = `magic_verify:${ip}`;
      const lockState = checkBruteForceLockout(verifyScope);
      if (lockState.locked) {
        return rateLimitResponse(lockState.retryAfterSec);
      }

      const user = consumeMagicLinkToken(parsed.data.token);
      if (!user) {
        recordAuthFailure(verifyScope);
        return NextResponse.json({ error: "Magic link token is invalid or expired." }, { status: 401 });
      }
      clearAuthFailures(verifyScope);
      const { rawToken } = createAuthSession(user.id, request.headers.get("user-agent") ?? "");
      const res = NextResponse.json({ authenticated: true, user });
      attachSessionCookie(res, rawToken, request);
      return res;
    }

    if (action === "reset_password") {
      const parsed = AuthPasswordResetSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid reset input." }, { status: 400 });
      }
      const resetScope = `reset_verify:${ip}`;
      const lockState = checkBruteForceLockout(resetScope);
      if (lockState.locked) {
        return rateLimitResponse(lockState.retryAfterSec);
      }

      const ok = consumePasswordResetToken(parsed.data.token, parsed.data.newPassword);
      if (!ok) {
        recordAuthFailure(resetScope);
        return NextResponse.json({ error: "Password reset token is invalid or expired." }, { status: 401 });
      }
      clearAuthFailures(resetScope);
      const res = NextResponse.json({ reset: true });
      clearSessionCookie(res, request);
      return res;
    }

    if (action === "delete_account") {
      const cookieVal = request.cookies.get(SESSION_COOKIE_NAME)?.value;
      const rawToken = cookieVal ? verifySignedSessionToken(cookieVal) : null;
      const sessionUser = rawToken ? getAuthSessionUser(rawToken) : null;
      if (!sessionUser) {
        return NextResponse.json({ error: "Active session required to delete your account." }, { status: 401 });
      }
      const password = String(body.password ?? "");
      if (!password) {
        return NextResponse.json({ error: "Confirm your current password to delete your account." }, { status: 400 });
      }
      const verified = authenticateAuthUser(sessionUser.email, password);
      if (!verified || verified.id !== sessionUser.id) {
        return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
      }
      deleteAccountAndData(sessionUser.id);
      const res = NextResponse.json({ deleted: true, authenticated: false, user: null });
      clearSessionCookie(res, request);
      return res;
    }

    return NextResponse.json({ error: "Unsupported auth action." }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Authentication error.") },
      { status: 400 }
    );
  }
}
