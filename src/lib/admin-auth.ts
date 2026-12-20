import crypto from "node:crypto";
import { NextResponse } from "next/server";

export const ADMIN_SESSION_COOKIE = "aki_admin_session";
const ADMIN_SESSION_TTL_SEC = 60 * 60 * 12; // 12 hours

function getAdminEmail(): string {
  return (process.env.AKI_ADMIN_EMAIL || "codewithansh00@gmail.com").trim().toLowerCase();
}

function getAdminPassword(): string {
  return process.env.AKI_ADMIN_PASSWORD || "iamansh";
}

function getSigningSecret(): string {
  if (process.env.AKI_SESSION_SECRET && process.env.AKI_SESSION_SECRET.length >= 16) {
    return process.env.AKI_SESSION_SECRET;
  }
  const g = globalThis as unknown as { __akiAdminSigningSecret?: string };
  if (!g.__akiAdminSigningSecret) {
    g.__akiAdminSigningSecret = crypto
      .createHash("sha256")
      .update(`aki-admin-secret:${process.cwd()}:${getAdminEmail()}`)
      .digest("hex");
  }
  return g.__akiAdminSigningSecret;
}

function safeEqualText(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function verifyAdminCredentials(email: string, password: string): boolean {
  const normalizedEmail = email.trim().toLowerCase();
  const emailOk = safeEqualText(normalizedEmail, getAdminEmail());
  const passOk = safeEqualText(password, getAdminPassword());
  return emailOk && passOk;
}

export function createAdminSessionToken(): string {
  const exp = Math.floor(Date.now() / 1000) + ADMIN_SESSION_TTL_SEC;
  const payload = Buffer.from(JSON.stringify({ sub: getAdminEmail(), role: "admin", exp })).toString("base64url");
  const sig = crypto.createHmac("sha256", getSigningSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token: string | null | undefined): { email: string } | null {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;

  const expected = crypto.createHmac("sha256", getSigningSecret()).update(payload).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      sub?: string;
      role?: string;
      exp?: number;
    };
    if (parsed.role !== "admin" || !parsed.sub || !parsed.exp) return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return { email: parsed.sub };
  } catch {
    return null;
  }
}

export function extractAdminCookie(request: Request): string | null {
  const raw = request.headers.get("cookie") ?? "";
  for (const part of raw.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === ADMIN_SESSION_COOKIE) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

export function getAdminSessionFromRequest(request: Request): { email: string } | null {
  return verifyAdminSessionToken(extractAdminCookie(request));
}

export function setAdminSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://"),
    path: "/",
    maxAge: ADMIN_SESSION_TTL_SEC,
  });
}

export function clearAdminSessionCookie(res: NextResponse): void {
  res.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://"),
    path: "/",
    maxAge: 0,
  });
}
