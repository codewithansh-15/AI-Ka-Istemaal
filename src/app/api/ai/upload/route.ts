import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, rateLimitResponse, toSafeErrorMessage, verifyApiAuth, verifySameOrigin } from "@/lib/security";
import { MAX_AI_UPLOAD_BYTES, parseUploadedDocument } from "@/lib/ai-tools";

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "ai_upload", 20, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }
    if (file.size > MAX_AI_UPLOAD_BYTES) {
      return NextResponse.json({ error: "File exceeds 4 MB limit." }, { status: 413 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const parsed = parseUploadedDocument({
      name: file.name,
      mimeType: file.type,
      buffer: Buffer.from(arrayBuffer),
    });

    return NextResponse.json({ attachment: parsed }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Failed to parse attachment.") },
      { status: 400 }
    );
  }
}
