import { NextRequest, NextResponse } from "next/server";
import {
  checkDbLockout,
  clearDbFailures,
  createPersistentSiteSession,
  createSiteUser,
  findSiteUser,
  getSiteSessionUser,
  recordProgressiveDbLockout,
  revokeSiteSession,
  SiteAuthProvider,
  verifySiteUserPassword,
} from "@/lib/db";
import { checkRateLimit, getClientIp, verifySameOrigin } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SITE_SESSION_COOKIE = "aki_site_session";
const TEN_YEARS_SECONDS = 60 * 60 * 24 * 365 * 10;

function setPersistentSessionCookie(res: NextResponse, token: string) {
  res.cookies.set(SITE_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && Boolean(process.env.VERCEL),
    path: "/",
    maxAge: TEN_YEARS_SECONDS,
  });
}

function clearPersistentSessionCookie(res: NextResponse) {
  res.cookies.set(SITE_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && Boolean(process.env.VERCEL),
    path: "/",
    maxAge: 0,
  });
}

function validateIdentifier(provider: SiteAuthProvider, identifier: string): string | null {
  const clean = identifier.trim();
  if (provider === "mobile") {
    const digits = clean.replace(/[\s\-()+]/g, "");
    if (!/^\d{7,15}$/.test(digits)) {
      return "Please enter a valid mobile number (7–15 digits).";
    }
    return null;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    return `Please enter a valid ${provider === "google" ? "Google" : "Apple"} email address.`;
  }
  return null;
}

export async function GET(request: NextRequest) {
  const token = request.cookies.get(SITE_SESSION_COOKIE)?.value;
  const user = getSiteSessionUser(token);
  return NextResponse.json({
    authenticated: Boolean(user),
    user,
  });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected" }, { status: 403 });
  }

  const rl = checkRateLimit(request, "site-user-auth", 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests. Please wait a moment." }, { status: 429 });
  }

  let body: {
    action?: "login" | "signup" | "logout";
    provider?: SiteAuthProvider;
    identifier?: string;
    displayName?: string;
    password?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  if (body.action === "logout") {
    const token = request.cookies.get(SITE_SESSION_COOKIE)?.value;
    revokeSiteSession(token);
    const res = NextResponse.json({ ok: true, authenticated: false, user: null });
    clearPersistentSessionCookie(res);
    return res;
  }

  const provider: SiteAuthProvider =
    body.provider === "google" || body.provider === "apple" || body.provider === "mobile"
      ? body.provider
      : "google";
  const identifier = (body.identifier ?? "").trim();
  const password = body.password ?? "";

  const idErr = validateIdentifier(provider, identifier);
  if (idErr) {
    return NextResponse.json({ error: idErr }, { status: 400 });
  }

  if (password.length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
  }

  if (body.action === "signup") {
    if (findSiteUser(provider, identifier)) {
      return NextResponse.json(
        { error: "An account with this email or mobile number already exists. Please switch to Log In." },
        { status: 409 }
      );
    }

    const user = createSiteUser({
      provider,
      identifier,
      displayName: body.displayName ?? "",
      password,
    });
    const { token } = createPersistentSiteSession(user.id);
    const res = NextResponse.json({ authenticated: true, user }, { status: 201 });
    setPersistentSessionCookie(res, token);
    return res;
  }

  if (body.action === "login") {
    const ip = getClientIp(request);
    const lockScope = `user:${ip}:${identifier.toLowerCase()}`;
    const lock = checkDbLockout(lockScope);
    if (lock.locked) {
      return NextResponse.json(
        { error: `Too many failed login attempts. Please wait ${lock.retryAfterSec}s before trying again.` },
        { status: 429, headers: { "Retry-After": String(lock.retryAfterSec) } }
      );
    }

    const existing = findSiteUser(provider, identifier);
    if (!existing) {
      return NextResponse.json(
        { error: "No account found. Please switch to Sign Up to create one." },
        { status: 404 }
      );
    }

    const verified = verifySiteUserPassword(provider, identifier, password);
    if (!verified) {
      const fail = recordProgressiveDbLockout(lockScope, 5, 30, 10, 3600);
      if (fail.locked) {
        return NextResponse.json(
          { error: `Too many wrong password attempts. Try again in ${fail.retryAfterSec}s.` },
          { status: 429, headers: { "Retry-After": String(fail.retryAfterSec) } }
        );
      }
      return NextResponse.json({ error: "Incorrect password. Please try again." }, { status: 401 });
    }

    clearDbFailures(lockScope);
    const { token } = createPersistentSiteSession(verified.id);
    const res = NextResponse.json({ authenticated: true, user: verified });
    setPersistentSessionCookie(res, token);
    return res;
  }

  return NextResponse.json({ error: "Unsupported auth action" }, { status: 400 });
}
