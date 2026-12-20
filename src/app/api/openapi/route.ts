import { NextRequest, NextResponse } from "next/server";
import { verifyApiAuth } from "@/lib/security";

export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    const auth = verifyApiAuth(request, { requiredRole: "owner", requireExplicitAuth: true });
    if (!auth.ok) {
      return NextResponse.json(
        { error: "OpenAPI specification is restricted in production unless authenticated." },
        { status: auth.status === 401 ? 403 : auth.status }
      );
    }
  }

  const spec = {
    openapi: "3.1.0",
    info: {
      title: "AI Ka Istemaal (AKI) API",
      version: "2.0.0",
      description:
        "Personal Digital Command Center REST API covering resources, projects, milestones, tasks, goals, calendar, focus sessions, encrypted vault, authentication, security telemetry, and local AI command routing.",
    },
    servers: [{ url: "http://localhost:3000", description: "Local Command OS Server" }],
    paths: {
      "/api/health": {
        get: { summary: "Liveness & readiness check", responses: { "200": { description: "Healthy" }, "500": { description: "DB Error" } } },
      },
      "/api/auth": {
        get: { summary: "Inspect current signed HttpOnly session", responses: { "200": { description: "Session status" } } },
        post: {
          summary: "Register, login, logout, magic-link & password reset flows",
          responses: { "200": { description: "Authenticated" }, "201": { description: "Registered" }, "401": { description: "Unauthorized" }, "429": { description: "Rate limited / locked" } },
        },
      },
      "/api/resources": {
        get: { summary: "List non-deleted resources across 12 domains", responses: { "200": { description: "Resource list" } } },
        post: { summary: "Create validated resource (Zod + Idempotency-Key)", responses: { "201": { description: "Created" }, "400": { description: "Validation error" }, "429": { description: "Rate limited" } } },
      },
      "/api/resources/{id}": {
        get: { summary: "Get single resource", responses: { "200": { description: "Found" }, "404": { description: "Not found" } } },
        patch: { summary: "Allowlisted field update (anti-mass-assignment)", responses: { "200": { description: "Updated" } } },
        delete: { summary: "Soft delete to Trash (?hard=true to permanently purge)", responses: { "200": { description: "Deleted" } } },
      },
      "/api/resources/{id}/launch": {
        post: { summary: "Increment launch telemetry and open safe URI/local folder", responses: { "200": { description: "Launched" } } },
      },
      "/api/tasks": {
        get: { summary: "List tasks", responses: { "200": { description: "Tasks" } } },
        post: { summary: "Create task", responses: { "201": { description: "Created" } } },
        patch: { summary: "Update task", responses: { "200": { description: "Updated" } } },
        delete: { summary: "Soft delete task", responses: { "200": { description: "Deleted" } } },
      },
      "/api/goals": {
        get: { summary: "List strategic goals", responses: { "200": { description: "Goals" } } },
        post: { summary: "Create goal", responses: { "201": { description: "Created" } } },
        patch: { summary: "Update goal progress", responses: { "200": { description: "Updated" } } },
        delete: { summary: "Delete goal", responses: { "200": { description: "Deleted" } } },
      },
      "/api/calendar": {
        get: { summary: "List calendar events", responses: { "200": { description: "Events" } } },
        post: { summary: "Create calendar event (Zod validated)", responses: { "201": { description: "Created" } } },
        patch: { summary: "Update calendar event", responses: { "200": { description: "Updated" } } },
        delete: { summary: "Delete calendar event", responses: { "200": { description: "Deleted" } } },
      },
      "/api/focus": {
        get: { summary: "List recent focus sessions", responses: { "200": { description: "Sessions" } } },
        post: { summary: "Log focus sprint", responses: { "201": { description: "Logged" } } },
      },
      "/api/vault": {
        get: { summary: "Get vault status & encrypted/decrypted entries", responses: { "200": { description: "Vault state" } } },
        post: { summary: "Initialize, unlock, lock, rotate passphrase, or store AES-256-GCM secret", responses: { "200": { description: "Success" }, "401": { description: "Wrong passphrase" }, "429": { description: "Brute force lockout" } } },
        delete: { summary: "Delete vault entry", responses: { "200": { description: "Deleted" } } },
      },
      "/api/security": {
        get: { summary: "Audit logs, salted API keys, feature flags, Trash, backups, structured logs", responses: { "200": { description: "Security state" } } },
        post: { summary: "Create/rotate/revoke API keys, toggle flags, restore/purge Trash, create backups", responses: { "200": { description: "Completed" } } },
      },
      "/api/ai/command": {
        post: { summary: "Local semantic intent parser & workspace recommendation engine", responses: { "200": { description: "AI synthesis & action links" } } },
      },
      "/api/workspace-extras": {
        get: { summary: "List project milestones, bookmark folders, and notifications", responses: { "200": { description: "Extras" } } },
        post: { summary: "Create milestone/folder or mark notification read", responses: { "200": { description: "Updated" } } },
      },
      "/api/analytics": {
        get: { summary: "Aggregated usage telemetry and 7-day rolling focus chart", responses: { "200": { description: "Summary" } } },
      },
      "/api/export": {
        get: { summary: "Download JSON workspace backup", responses: { "200": { description: "JSON download" } } },
      },
      "/api/import": {
        post: { summary: "Merge validated JSON workspace snapshot", responses: { "200": { description: "Merged" } } },
      },
    },
  };
  return NextResponse.json(spec);
}
