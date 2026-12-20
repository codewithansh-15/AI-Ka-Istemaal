import { NextRequest, NextResponse } from "next/server";
import { deleteResource, getResourceById, updateResource } from "@/lib/db";
import { checkRateLimit, rateLimitResponse, toSafeErrorMessage, verifyApiAuth, verifySameOrigin } from "@/lib/security";
import { pickAllowedResourcePatch } from "@/lib/validation";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await context.params;
  const item = getResourceById(id);
  if (!item) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }
  return NextResponse.json({ item });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "resources_write", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const { id } = await context.params;
    const body = (await request.json()) as Record<string, unknown>;
    const allowedPatch = pickAllowedResourcePatch(body);
    const updated = updateResource(id, allowedPatch);
    if (!updated) {
      return NextResponse.json({ error: "Resource not found." }, { status: 404 });
    }
    return NextResponse.json({ item: updated });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Failed to update resource.") },
      { status: 400 }
    );
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "resources_write", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const hard = searchParams.get("hard") === "true";
  const removed = deleteResource(id, hard);
  if (!removed) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true, softDeleted: !hard });
}
