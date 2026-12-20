import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createResource, deleteResource, listResources, updateResource } from "@/lib/db";
import { checkRateLimit, rateLimitResponse, toSafeErrorMessage, verifyApiAuth, verifySameOrigin } from "@/lib/security";
import { ResourceItem } from "@/lib/types";
import {
  ALLOWED_RESOURCE_STATUSES,
  sanitizeText,
  validateLaunchUri,
  validateLocalPath,
  validateSafeUrl,
} from "@/lib/validation";

const ProjectCreateSchema = z.object({
  title: z.string().trim().min(1, "Project title is required").max(160),
  subtitle: z.string().trim().max(280).optional().default(""),
  url: z.string().trim().max(2000).optional().default(""),
  localPath: z.string().trim().max(1000).optional().default(""),
  launchUri: z.string().trim().max(2000).optional().default(""),
  status: z.enum(["in_progress", "active", "paused", "completed", "archived"]).optional().default("in_progress"),
  stack: z.union([z.array(z.string().trim().max(40)), z.string().max(400)]).optional(),
  progress: z.coerce.number().min(0).max(100).optional().default(0),
  devPort: z.union([z.coerce.number().int().min(1).max(65535), z.literal(""), z.undefined()]).optional(),
  notes: z.string().trim().max(4000).optional().default(""),
});

function formatProject(r: ResourceItem) {
  return {
    id: r.id,
    title: r.title,
    subtitle: r.subtitle,
    url: r.url,
    localPath: r.localPath,
    launchUri: r.launchUri,
    status: r.status,
    stack: r.metadata.stack ?? [],
    progress: r.metadata.progress ?? 0,
    devPort: r.metadata.devPort ?? null,
    notes: r.notes,
    updatedAt: r.updatedAt,
    resource: r,
  };
}

function parseStackList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((s) => sanitizeText(s, 40)).filter(Boolean).slice(0, 12);
  }
  if (typeof raw === "string") {
    return raw
      .split(",")
      .map((s) => sanitizeText(s, 40))
      .filter(Boolean)
      .slice(0, 12);
  }
  return [];
}

/**
 * Simple, clean Projects REST API (`/api/projects`)
 * GET: list user projects
 * POST: create a project with minimal `{ title, subtitle?, stack?, url?, localPath? }`
 * PATCH: update project status/progress/metadata
 * DELETE: remove project (`?id=...`, optional `&hard=true`)
 */
export async function GET(request: NextRequest) {
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "projects_read", 120, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  const items = listResources({ domain: "software_project" }).map(formatProject);
  return NextResponse.json({ items, count: items.length });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "projects_write", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const body = await request.json();
    const parsed = ProjectCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid project payload." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const stack = parseStackList(d.stack);
    const created = createResource({
      domain: "software_project",
      title: sanitizeText(d.title, 160),
      subtitle: sanitizeText(d.subtitle, 280),
      url: d.url ? validateSafeUrl(d.url, true) : "",
      localPath: d.localPath ? validateLocalPath(d.localPath) : "",
      launchUri: d.launchUri ? validateLaunchUri(d.launchUri) : "",
      status: d.status,
      isPinned: false,
      isFavorite: false,
      tags: stack.slice(0, 4).map((t) => t.toLowerCase()),
      notes: sanitizeText(d.notes, 4000),
      accentColor: "#A855F7",
      metadata: {
        stack,
        progress: Math.round(d.progress),
        devPort: typeof d.devPort === "number" ? d.devPort : undefined,
      },
    });

    return NextResponse.json({ item: formatProject(created), resource: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Failed to create project.") },
      { status: 400 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "projects_write", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = sanitizeText(body.id, 60);
    if (!id) return NextResponse.json({ error: "Project id is required." }, { status: 400 });

    const existing = listResources({ domain: "software_project" }).find((p) => p.id === id);
    if (!existing) return NextResponse.json({ error: "Project not found." }, { status: 404 });

    const patch: Partial<ResourceItem> = {};
    if (typeof body.title === "string") {
      const title = sanitizeText(body.title, 160);
      if (!title) return NextResponse.json({ error: "Title cannot be empty." }, { status: 400 });
      patch.title = title;
    }
    if (typeof body.subtitle === "string") patch.subtitle = sanitizeText(body.subtitle, 280);
    if (typeof body.url === "string") patch.url = validateSafeUrl(body.url, true);
    if (typeof body.localPath === "string") patch.localPath = validateLocalPath(body.localPath);
    if (typeof body.launchUri === "string") patch.launchUri = validateLaunchUri(body.launchUri);
    if (typeof body.status === "string" && ALLOWED_RESOURCE_STATUSES.has(body.status)) {
      patch.status = body.status as ResourceItem["status"];
    }
    if (typeof body.notes === "string") patch.notes = sanitizeText(body.notes, 4000);

    const nextMeta = { ...existing.metadata };
    if (body.stack !== undefined) nextMeta.stack = parseStackList(body.stack);
    if (typeof body.progress === "number" && Number.isFinite(body.progress)) {
      nextMeta.progress = Math.max(0, Math.min(100, Math.round(body.progress)));
    }
    if (typeof body.devPort === "number" && Number.isFinite(body.devPort)) {
      nextMeta.devPort = Math.round(body.devPort);
    }
    patch.metadata = nextMeta;

    const updated = updateResource(id, patch);
    return NextResponse.json({ item: formatProject(updated!), resource: updated });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Failed to update project.") },
      { status: 400 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "projects_write", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  const { searchParams } = new URL(request.url);
  const id = sanitizeText(searchParams.get("id") ?? "", 60);
  if (!id) return NextResponse.json({ error: "Project id is required." }, { status: 400 });
  const hard = searchParams.get("hard") === "true";
  const removed = deleteResource(id, hard);
  if (!removed) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
