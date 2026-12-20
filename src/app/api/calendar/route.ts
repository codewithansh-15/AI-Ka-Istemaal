import { NextRequest, NextResponse } from "next/server";
import { createCalendarEvent, deleteCalendarEvent, listCalendarEvents, updateCalendarEvent } from "@/lib/db";
import { CreateCalendarEventSchema } from "@/lib/schemas";
import { checkRateLimit, rateLimitResponse, toSafeErrorMessage, verifyApiAuth, verifySameOrigin } from "@/lib/security";
import { sanitizeText } from "@/lib/validation";
import { CalendarCategory } from "@/lib/types";

const VALID_CATEGORIES = new Set<CalendarCategory>(["focus", "deadline", "meeting", "learning", "personal"]);

export async function GET(request: NextRequest) {
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "calendar_read", 90, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  return NextResponse.json({ items: listCalendarEvents() });
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "calendar_write", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  try {
    const body = await request.json();
    const parsed = CreateCalendarEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid calendar event payload." },
        { status: 400 }
      );
    }
    const item = createCalendarEvent(parsed.data);
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Failed to create event.") },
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

  const rl = checkRateLimit(request, "calendar_write", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = sanitizeText(body.id, 60);
    if (!id) return NextResponse.json({ error: "Event id required." }, { status: 400 });
    const patch: Record<string, unknown> = {};
    if (typeof body.title === "string") patch.title = sanitizeText(body.title, 160);
    if (typeof body.description === "string") patch.description = sanitizeText(body.description, 500);
    if (typeof body.eventDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.eventDate)) {
      patch.eventDate = body.eventDate;
    }
    if (typeof body.startTime === "string") patch.startTime = sanitizeText(body.startTime, 10);
    if (typeof body.endTime === "string") patch.endTime = sanitizeText(body.endTime, 10);
    if (typeof body.category === "string" && VALID_CATEGORIES.has(body.category as CalendarCategory)) {
      patch.category = body.category;
    }
    const item = updateCalendarEvent(id, patch);
    if (!item) return NextResponse.json({ error: "Event not found." }, { status: 404 });
    return NextResponse.json({ item });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Failed to update event.") },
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

  const rl = checkRateLimit(request, "calendar_write", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id") ?? "";
  if (!id) return NextResponse.json({ error: "Event id required." }, { status: 400 });
  const deleted = deleteCalendarEvent(id);
  if (!deleted) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
