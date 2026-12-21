import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSessionFromRequest } from "@/lib/admin-auth";
import {
  createResourcePersistent,
  deleteResourcePersistent,
  getResourcesPersistent,
  isCloudBlobEnabled,
  uploadAssetToCloudBlob,
} from "@/lib/cloud-store";
import { checkRateLimit, toSafeErrorMessage, verifySameOrigin } from "@/lib/security";
import { detectVerifiedImageMime } from "@/lib/ai-tools";
import { validateSafeUrl } from "@/lib/validation";
import type { ResourceDomain } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_ADMIN_DOMAINS: ResourceDomain[] = [
  "software_project",
  "browser_game",
  "web_app",
  "website",
  "digital_resource",
  "online_course",
];

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_SKILL_FILE_BYTES = 15 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
};

function formatBytesLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function revalidateAllPublicViews() {
  revalidatePath("/");
  revalidatePath("/workspace");
  revalidatePath("/workspace/projects");
  revalidatePath("/workspace/games");
  revalidatePath("/workspace/apps");
  revalidatePath("/workspace/websites");
  revalidatePath("/workspace/courses");
  revalidatePath("/workspace/goals");
}

export async function GET(request: NextRequest) {
  if (!getAdminSessionFromRequest(request)) {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category")?.trim();
  const all = await getResourcesPersistent();
  const items =
    category && category !== "all" && ALLOWED_ADMIN_DOMAINS.includes(category as ResourceDomain)
      ? all.filter((r) => r.domain === category)
      : all.filter((r) => ALLOWED_ADMIN_DOMAINS.includes(r.domain));

  return NextResponse.json({ items, count: items.length });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected" }, { status: 403 });
  }
  if (!getAdminSessionFromRequest(request)) {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }
  const rl = checkRateLimit(request, "admin-proj", 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  try {
    const contentType = request.headers.get("content-type") ?? "";
    let domain: ResourceDomain = "software_project";
    let title = "";
    let description = "";
    let rawUrl = "";
    let publishedBy = "Ansh";
    let stack = "";
    let imageUrl = "";
    let uploadedSkillUrl = "";
    let assetType: string | undefined;
    let fileSizeLabel: string | undefined;
    let snippet: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const rawCat = String(form.get("category") ?? "software_project").trim();
      if (ALLOWED_ADMIN_DOMAINS.includes(rawCat as ResourceDomain)) {
        domain = rawCat as ResourceDomain;
      }
      title = String(form.get("title") ?? "").trim();
      description = String(form.get("description") ?? "").trim();
      rawUrl = String(form.get("url") ?? "").trim();
      publishedBy = String(form.get("publishedBy") ?? "Ansh").trim() || "Ansh";
      stack = String(form.get("stack") ?? "").trim();
      const externalImg = String(form.get("imageUrl") ?? "").trim();
      const file = form.get("image");
      const skillFile = form.get("skillFile");

      if (file instanceof File && file.size > 0) {
        if (file.size > MAX_IMAGE_BYTES) {
          return NextResponse.json({ error: "Image must be 4 MB or smaller." }, { status: 400 });
        }
        const buf = Buffer.from(await file.arrayBuffer());
        const verifiedMime = detectVerifiedImageMime(buf);
        if (!verifiedMime || !MIME_TO_EXT[verifiedMime]) {
          return NextResponse.json({ error: "Only valid PNG, JPEG, GIF, or WEBP images are allowed." }, { status: 400 });
        }
        if (isCloudBlobEnabled()) {
          imageUrl = await uploadAssetToCloudBlob({
            folder: "items",
            ext: MIME_TO_EXT[verifiedMime],
            contentType: verifiedMime,
            buffer: buf,
          });
        } else {
          imageUrl = `data:${verifiedMime};base64,${buf.toString("base64")}`;
        }
      } else if (externalImg) {
        imageUrl = validateSafeUrl(externalImg, true);
      }

      if (skillFile instanceof File && skillFile.size > 0) {
        if (skillFile.size > MAX_SKILL_FILE_BYTES) {
          return NextResponse.json({ error: "Skill file must be 15 MB or smaller." }, { status: 400 });
        }
        const buf = Buffer.from(await skillFile.arrayBuffer());
        const lowerName = skillFile.name.toLowerCase();
        const isPdfMagic =
          buf.length >= 5 &&
          buf[0] === 0x25 &&
          buf[1] === 0x50 &&
          buf[2] === 0x44 &&
          buf[3] === 0x46 &&
          buf[4] === 0x2d;

        if (isPdfMagic) {
          if (isCloudBlobEnabled()) {
            uploadedSkillUrl = await uploadAssetToCloudBlob({
              folder: "skills",
              ext: "pdf",
              contentType: "application/pdf",
              buffer: buf,
            });
          } else {
            const uploadDir = path.join(process.cwd(), "public", "uploads", "skills");
            fs.mkdirSync(uploadDir, { recursive: true });
            const filename = `skill-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.pdf`;
            fs.writeFileSync(path.join(uploadDir, filename), buf);
            uploadedSkillUrl = `/uploads/skills/${filename}`;
          }
          assetType = "PDF";
          fileSizeLabel = formatBytesLabel(buf.length);
        } else if (lowerName.endsWith(".md") || skillFile.type === "text/markdown" || skillFile.type === "text/plain") {
          if (buf.includes(0x00)) {
            return NextResponse.json({ error: "Invalid markdown file content." }, { status: 400 });
          }
          if (isCloudBlobEnabled()) {
            uploadedSkillUrl = await uploadAssetToCloudBlob({
              folder: "skills",
              ext: "md",
              contentType: "text/markdown; charset=utf-8",
              buffer: buf,
            });
          } else {
            const uploadDir = path.join(process.cwd(), "public", "uploads", "skills");
            fs.mkdirSync(uploadDir, { recursive: true });
            const filename = `skill-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.md`;
            fs.writeFileSync(path.join(uploadDir, filename), buf);
            uploadedSkillUrl = `/uploads/skills/${filename}`;
          }
          assetType = "SKILL.MD";
          fileSizeLabel = formatBytesLabel(buf.length);
          snippet = buf.toString("utf8").slice(0, 280);
        } else {
          return NextResponse.json(
            { error: "Only valid .pdf or .md (skill.md) files are allowed for Skills." },
            { status: 400 }
          );
        }
      }
    } else {
      const body = (await request.json()) as {
        category?: string;
        title?: string;
        description?: string;
        url?: string;
        publishedBy?: string;
        imageUrl?: string;
        stack?: string;
      };
      const rawCat = (body.category ?? "software_project").trim();
      if (ALLOWED_ADMIN_DOMAINS.includes(rawCat as ResourceDomain)) {
        domain = rawCat as ResourceDomain;
      }
      title = (body.title ?? "").trim();
      description = (body.description ?? "").trim();
      rawUrl = (body.url ?? "").trim();
      publishedBy = (body.publishedBy ?? "Ansh").trim() || "Ansh";
      stack = (body.stack ?? "").trim();
      const externalImg = (body.imageUrl ?? "").trim();
      if (externalImg) {
        imageUrl = validateSafeUrl(externalImg, true);
      }
    }

    if (!title || title.length < 2) {
      return NextResponse.json({ error: "Title is required (min 2 chars)." }, { status: 400 });
    }
    if (!description || description.length < 4) {
      return NextResponse.json({ error: "Description is required." }, { status: 400 });
    }

    const safeUrl = uploadedSkillUrl || (rawUrl ? validateSafeUrl(rawUrl, false) : "");

    const stackList = stack
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 6);

    const item = await createResourcePersistent({
      domain,
      title: title.slice(0, 120),
      subtitle: description.slice(0, 400),
      url: safeUrl,
      tags: stackList.length > 0 ? stackList : [domain === "digital_resource" ? assetType || "Skill" : "Featured"],
      metadata: {
        stack: stackList.length > 0 ? stackList : ["Featured"],
        progress: 100,
        imageUrl: imageUrl || undefined,
        publishedBy: publishedBy.slice(0, 80),
        assetType,
        fileSizeLabel,
        snippet,
      },
    });

    revalidateAllPublicViews();
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: toSafeErrorMessage(err, "Failed to publish item") }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected" }, { status: 403 });
  }
  if (!getAdminSessionFromRequest(request)) {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim() ?? "";
  if (!id) {
    return NextResponse.json({ error: "Item id is required" }, { status: 400 });
  }
  const deleted = await deleteResourcePersistent(id);
  if (!deleted) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }
  revalidateAllPublicViews();
  return NextResponse.json({ deleted: true, id });
}
