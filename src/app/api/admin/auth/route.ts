import { NextRequest, NextResponse } from "next/server";
import {
  clearAdminSessionCookie,
  createAdminSessionToken,
  getAdminSessionFromRequest,
  setAdminSessionCookie,
  verifyAdminCredentials,
} from "@/lib/admin-auth";
import { checkDbLockout, clearDbFailures, recordProgressiveDbLockout } from "@/lib/db";
import { checkRateLimit, getClientIp, verifySameOrigin } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const fresh = searchParams.get("fresh") === "1";
  const ip = getClientIp(request);
  const lock = checkDbLockout(`admin:${ip}`);

  // Enforce Gmail + password verification every time /admin is opened or reloaded
  if (fresh) {
    const res = NextResponse.json({
      authenticated: false,
      email: null,
      locked: lock.locked,
      retryAfterSec: lock.locked ? lock.retryAfterSec : 0,
    });
    clearAdminSessionCookie(res);
    return res;
  }

  const session = getAdminSessionFromRequest(request);
  return NextResponse.json({
    authenticated: Boolean(session),
    email: session?.email ?? null,
    locked: lock.locked,
    retryAfterSec: lock.locked ? lock.retryAfterSec : 0,
  });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected" }, { status: 403 });
  }

  const rl = checkRateLimit(request, "admin-auth", 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait before trying again.", locked: true, retryAfterSec: rl.retryAfterSec },
      { status: 429 }
    );
  }

  let body: { action?: string; email?: string; password?: string };
  try {
    body = (await request.json()) as { action?: string; email?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  if (body.action === "logout") {
    const res = NextResponse.json({ ok: true, authenticated: false });
    clearAdminSessionCookie(res);
    return res;
  }

  const ip = getClientIp(request);
  const lockScope = `admin:${ip}`;
  const lock = checkDbLockout(lockScope);
  if (lock.locked) {
    return NextResponse.json(
      {
        error: `Too many wrong password attempts. Please wait ${lock.retryAfterSec}s before trying again.`,
        locked: true,
        retryAfterSec: lock.retryAfterSec,
      },
      { status: 429, headers: { "Retry-After": String(lock.retryAfterSec) } }
    );
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!verifyAdminCredentials(email, password)) {
    const result = recordProgressiveDbLockout(lockScope, 3, 30, 7, 86_400);
    if (result.locked) {
      const durationLabel = result.retryAfterSec >= 86_400 ? "24 hours" : `${result.retryAfterSec}s`;
      return NextResponse.json(
        {
          error: `Too many wrong attempts (#${result.failures}). Login locked for ${durationLabel}.`,
          locked: true,
          retryAfterSec: result.retryAfterSec,
          failures: result.failures,
        },
        { status: 429, headers: { "Retry-After": String(result.retryAfterSec) } }
      );
    }

    const hint =
      result.remainingBeforeLock === 0
        ? "Next wrong attempt will trigger a cooldown timer."
        : `${result.remainingBeforeLock} attempt${result.remainingBeforeLock === 1 ? "" : "s"} left before cooldown timer.`;
    return NextResponse.json(
      {
        error: `Invalid admin credentials. ${hint}`,
        locked: false,
        retryAfterSec: 0,
        failures: result.failures,
      },
      { status: 401 }
    );
  }

  clearDbFailures(lockScope);
  const token = createAdminSessionToken();
  const res = NextResponse.json({ ok: true, authenticated: true, email: email.toLowerCase() });
  setAdminSessionCookie(res, token);
  return res;
}
