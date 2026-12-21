import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSessionFromRequest } from "@/lib/admin-auth";
import {
  createBlogPersistent,
  deleteBlogPersistent,
  getBlogsPersistent,
  isCloudBlobEnabled,
  uploadAssetToCloudBlob,
} from "@/lib/cloud-store";
import { checkRateLimit, toSafeErrorMessage, verifySameOrigin } from "@/lib/security";
import { detectVerifiedImageMime } from "@/lib/ai-tools";
import { validateSafeUrl } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BLOG_IMAGE_BYTES = 2 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
};

export async function GET(request: NextRequest) {
  if (!getAdminSessionFromRequest(request)) {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }
  const items = await getBlogsPersistent();
  const totalViews = items.reduce((acc, b) => acc + b.views, 0);
  return NextResponse.json({ items, totalViews });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected" }, { status: 403 });
  }
  if (!getAdminSessionFromRequest(request)) {
    return NextResponse.json({ error: "Admin authentication required" }, { status: 401 });
  }
  const rl = checkRateLimit(request, "admin-blog", 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  try {
    const contentType = request.headers.get("content-type") ?? "";
    let title = "";
    let description = "";
    let postedBy = "Ansh";
    let imageUrl = "";

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      title = String(form.get("title") ?? "").trim();
      description = String(form.get("description") ?? "").trim();
      postedBy = String(form.get("postedBy") ?? "Ansh").trim() || "Ansh";
      const externalImg = String(form.get("imageUrl") ?? "").trim();
      const file = form.get("image");

      if (file instanceof File && file.size > 0) {
        if (file.size > MAX_BLOG_IMAGE_BYTES) {
          return NextResponse.json({ error: "Blog image must be 2 MB or smaller." }, { status: 400 });
        }
        const buf = Buffer.from(await file.arrayBuffer());
        const verifiedMime = detectVerifiedImageMime(buf);
        if (!verifiedMime || !MIME_TO_EXT[verifiedMime]) {
          return NextResponse.json({ error: "Only valid PNG, JPEG, GIF, or WEBP images are allowed." }, { status: 400 });
        }
        if (isCloudBlobEnabled()) {
          imageUrl = await uploadAssetToCloudBlob({
            folder: "blogs",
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
    } else {
      const body = (await request.json()) as {
        title?: string;
        description?: string;
        imageUrl?: string;
        postedBy?: string;
      };
      title = (body.title ?? "").trim();
      description = (body.description ?? "").trim();
      postedBy = (body.postedBy ?? "Ansh").trim() || "Ansh";
      const rawImg = (body.imageUrl ?? "").trim();
      if (rawImg) {
        imageUrl = validateSafeUrl(rawImg, true);
      }
    }

    if (!title || title.length < 2) {
      return NextResponse.json({ error: "Blog title is required." }, { status: 400 });
    }
    if (!description || description.length < 6) {
      return NextResponse.json({ error: "Blog description is required." }, { status: 400 });
    }
    if (description.length > 5000) {
      return NextResponse.json({ error: "Blog description must be 5,000 characters or fewer." }, { status: 400 });
    }

    const item = await createBlogPersistent({ title, description, imageUrl, postedBy });
    revalidatePath("/");
    revalidatePath("/blogs");
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: toSafeErrorMessage(err, "Failed to publish blog") }, { status: 400 });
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
    return NextResponse.json({ error: "Blog id is required" }, { status: 400 });
  }
  const ok = await deleteBlogPersistent(id);
  if (!ok) {
    return NextResponse.json({ error: "Blog not found" }, { status: 404 });
  }
  revalidatePath("/");
  revalidatePath("/blogs");
  return NextResponse.json({ deleted: true, id });
}
