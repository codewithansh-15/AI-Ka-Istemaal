import { NextRequest, NextResponse } from "next/server";
import { hasRolePermission, SESSION_COOKIE_NAME, UserRole, verifySignedSessionToken } from "./auth";
import { generateApiKeyToken, hashApiKey, verifyApiKeyHash } from "./crypto";
import {
  checkDbLockout,
  clearDbFailures,
  consumeDbRateLimit,
  getAuthSessionUser,
  recordDbFailure,
  verifyBearerApiKey,
} from "./db";

export { generateApiKeyToken, hashApiKey, verifyApiKeyHash };

export function getClientIp(request: NextRequest): string {
  // Prefer platform-set single-IP headers over client-spoofable X-Forwarded-For[0] (Audit 6.1)
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  const vercelIp = request.headers.get("x-vercel-forwarded-for")?.split(",").pop()?.trim();
  if (vercelIp) return vercelIp;
  const flyIp = request.headers.get("fly-client-ip")?.trim();
  if (flyIp) return flyIp;

  if (process.env.AKI_TRUST_PROXY === "true") {
    const fwd = request.headers.get("x-forwarded-for");
    if (fwd) {
      const hops = fwd.split(",").map((s) => s.trim()).filter(Boolean);
      if (hops.length > 0) return hops[hops.length - 1];
    }
  }

  return request.headers.get("x-real-ip")?.trim() || "127.0.0.1";
}

export function checkRateLimit(
  request: NextRequest,
  bucketName: string,
  limit = 60,
  windowMs = 60_000,
  extraScope = ""
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const key = extraScope
    ? `${bucketName}:${getClientIp(request)}:${extraScope}`
    : `${bucketName}:${getClientIp(request)}`;
  return consumeDbRateLimit(key, limit, windowMs);
}

export function rateLimitResponse(retryAfterSec: number): NextResponse {
  return NextResponse.json(
    { error: "Rate limit exceeded. Please slow down and retry shortly." },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSec),
      },
    }
  );
}

// Persistent Brute-force lockout tracking (survives server restarts — Audit 2.4 & 6.1)
export function checkBruteForceLockout(scope: string): { locked: boolean; retryAfterSec: number } {
  return checkDbLockout(scope);
}

export function recordAuthFailure(scope: string): { locked: boolean; failures: number; retryAfterSec: number } {
  return recordDbFailure(scope, 5, 60_000);
}

export function clearAuthFailures(scope: string): void {
  clearDbFailures(scope);
}

// CSRF / Same-Origin check for state-changing browser requests (Audit 6.5)
export function verifySameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Non-browser curl/API calls without Origin header
  const host = request.headers.get("host");
  if (!host) return false;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host === host;
  } catch {
    return false;
  }
}

/**
 * Redacts internal SQLite/Node stack traces & local filesystem paths from API error responses (Audit 5.6).
 */
export function toSafeErrorMessage(error: unknown, fallback = "Request could not be processed."): string {
  if (!(error instanceof Error)) return fallback;
  const msg = error.message;
  if (
    !msg ||
    msg.includes("SQLITE") ||
    msg.includes("ENOENT") ||
    /[A-Za-z]:\\|\/(?:home|Users|var|etc|app)\//.test(msg)
  ) {
    return fallback;
  }
  return msg.slice(0, 220);
}

export interface ApiAuthResult {
  ok: true;
  actorId: string;
  role: UserRole;
  authenticated: boolean;
}

export interface ApiAuthFailure {
  ok: false;
  status: 401 | 403;
  error: string;
}

/**
 * Verifies signed HttpOnly session cookie or Bearer API key on private routes (Audit 2.1, 2.5, 3.3).
 * In local desktop mode (`AKI_REQUIRE_AUTH !== "true"`), unauthenticated local requests resolve to local-owner,
 * while invalid/tampered tokens or insufficient roles are always rejected.
 */
export function verifyApiAuth(
  request: NextRequest,
  options?: { requiredRole?: UserRole; requireExplicitAuth?: boolean }
): ApiAuthResult | ApiAuthFailure {
  const authHeader = request.headers.get("authorization") ?? "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    const rawKey = authHeader.slice(7).trim();
    const apiKey = verifyBearerApiKey(rawKey);
    if (!apiKey) {
      return { ok: false, status: 401, error: "Invalid or revoked API key." };
    }
    return { ok: true, actorId: `key:${apiKey.id}`, role: "owner", authenticated: true };
  }

  const cookieVal = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (cookieVal) {
    const rawToken = verifySignedSessionToken(cookieVal);
    const user = rawToken ? getAuthSessionUser(rawToken) : null;
    if (!user) {
      return { ok: false, status: 401, error: "Session expired or invalid." };
    }
    if (options?.requiredRole && !hasRolePermission(user.role, options.requiredRole)) {
      return { ok: false, status: 403, error: "Insufficient permissions for this resource." };
    }
    return { ok: true, actorId: `user:${user.id}`, role: user.role, authenticated: true };
  }

  if (options?.requireExplicitAuth || process.env.AKI_REQUIRE_AUTH === "true") {
    return { ok: false, status: 401, error: "Authentication required." };
  }

  return { ok: true, actorId: "local-owner", role: "owner", authenticated: false };
}
