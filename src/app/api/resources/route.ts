import { NextRequest, NextResponse } from "next/server";
import { createResource, listResources } from "@/lib/db";
import { getResourcesPersistent, isCloudBlobEnabled } from "@/lib/cloud-store";
import { CreateResourceSchema } from "@/lib/schemas";
import { checkRateLimit, rateLimitResponse, toSafeErrorMessage, verifyApiAuth, verifySameOrigin } from "@/lib/security";
import { getIdempotentResponse, setIdempotentResponse } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "resources_read", 120, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const { searchParams } = new URL(request.url);
  const domain = searchParams.get("domain") ?? undefined;
  const q = searchParams.get("q") ?? undefined;
  const pinnedOnly = searchParams.get("pinned") === "true";

  let items = isCloudBlobEnabled() ? await getResourcesPersistent() : listResources({ domain, q, pinnedOnly });
  if (isCloudBlobEnabled()) {
    if (domain) items = items.filter((r) => r.domain === domain);
    if (pinnedOnly) items = items.filter((r) => r.isPinned);
    if (q) {
      const needle = q.toLowerCase();
      items = items.filter(
        (r) =>
          r.title.toLowerCase().includes(needle) ||
          r.subtitle.toLowerCase().includes(needle) ||
          r.tags.some((t) => t.toLowerCase().includes(needle))
      );
    }
  }
  return NextResponse.json({ items });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "resources_write", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const idempotencyKey = request.headers.get("idempotency-key");
  const cached = getIdempotentResponse(idempotencyKey);
  if (cached) {
    return NextResponse.json(cached.body, { status: cached.status });
  }

  try {
    const body = await request.json();
    const parsed = CreateResourceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid resource payload." },
        { status: 400 }
      );
    }

    const item = createResource({
      ...parsed.data,
      metadata: parsed.data.metadata as Record<string, never>,
    });

    const responseBody = { item };
    setIdempotentResponse(idempotencyKey, 201, responseBody);
    return NextResponse.json(responseBody, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Failed to create resource.") },
      { status: 400 }
    );
  }
}
