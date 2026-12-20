import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getEnvConfig } from "./env";

export type UserRole = "owner" | "member" | "viewer";

export const SESSION_COOKIE_NAME = "aki_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

const ROLE_WEIGHT: Record<UserRole, number> = {
  viewer: 1,
  member: 2,
  owner: 3,
};

export function hasRolePermission(userRole: UserRole, requiredRole: UserRole): boolean {
  return ROLE_WEIGHT[userRole] >= ROLE_WEIGHT[requiredRole];
}

export function assertOwnership(recordOwnerId: string, actorUserId: string, actorRole: UserRole): boolean {
  if (actorRole === "owner" && recordOwnerId === actorUserId) return true;
  return recordOwnerId === actorUserId;
}

export function hashPassword(password: string, saltHex?: string): { saltHex: string; hashHex: string } {
  const salt = saltHex ?? crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, Buffer.from(salt, "hex"), 64, {
    N: 16384,
    r: 8,
    p: 1,
  });
  return { saltHex: salt, hashHex: derived.toString("hex") };
}

export function verifyPassword(password: string, saltHex: string, expectedHashHex: string): boolean {
  const { hashHex } = hashPassword(password, saltHex);
  const actual = Buffer.from(hashHex, "hex");
  const expected = Buffer.from(expectedHashHex, "hex");
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export function generateOpaqueToken(bytes = 32): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(bytes).toString("hex");
  const tokenHash = hashOpaqueToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashOpaqueToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function signSessionToken(rawToken: string): string {
  const { sessionSecret } = getEnvConfig();
  const sig = crypto.createHmac("sha256", sessionSecret).update(rawToken).digest("hex");
  return `${rawToken}.${sig}`;
}

export function verifySignedSessionToken(cookieValue: string): string | null {
  const parts = cookieValue.split(".");
  if (parts.length !== 2) return null;
  const [rawToken, providedSig] = parts;
  if (!rawToken || !providedSig) return null;

  const { sessionSecret } = getEnvConfig();
  const expectedSig = crypto.createHmac("sha256", sessionSecret).update(rawToken).digest("hex");
  const a = Buffer.from(providedSig, "hex");
  const b = Buffer.from(expectedSig, "hex");
  if (a.length !== b.length) return null;
  return crypto.timingSafeEqual(a, b) ? rawToken : null;
}

function shouldUseSecureCookie(request?: NextRequest): boolean {
  const { nodeEnv } = getEnvConfig();
  if (request) {
    const xfProto = request.headers.get("x-forwarded-proto")?.split(",")[0].trim().toLowerCase();
    if (xfProto === "https" || request.nextUrl.protocol === "https:") return true;
    const host = request.headers.get("host") ?? "";
    if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) return false;
  }
  return nodeEnv === "production" && process.env.AKI_ALLOW_HTTP_LOCAL !== "true";
}

export function attachSessionCookie(response: NextResponse, rawToken: string, request?: NextRequest): void {
  const signed = signSessionToken(rawToken);
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: signed,
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(request),
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse, request?: NextRequest): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(request),
    path: "/",
    maxAge: 0,
  });
}
