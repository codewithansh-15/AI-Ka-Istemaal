import { NextRequest, NextResponse } from "next/server";
import { createGoal, createResource, createTask, listGoals, listResources, listTasks, updateWorkspaceSettings } from "@/lib/db";
import { checkRateLimit, rateLimitResponse, toSafeErrorMessage, verifyApiAuth, verifySameOrigin } from "@/lib/security";
import {
  ALLOWED_RESOURCE_STATUSES,
  ALLOWED_TASK_PRIORITIES,
  ALLOWED_TASK_STATUSES,
  pickAllowedSettingsPatch,
  sanitizeText,
  validateLaunchUri,
  validateLocalPath,
  validateSafeUrl,
} from "@/lib/validation";
import { DOMAIN_CATALOG, ResourceDomain } from "@/lib/types";

const VALID_DOMAINS = new Set(DOMAIN_CATALOG.filter((d) => d.id !== "task_goal").map((d) => d.id));

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request, { requiredRole: "owner" });
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "import_write", 10, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const body = (await request.json()) as {
      settings?: Record<string, unknown>;
      resources?: Array<Record<string, unknown>>;
      tasks?: Array<Record<string, unknown>>;
      goals?: Array<Record<string, unknown>>;
    };

    const existingTitles = new Set(listResources().map((r) => `${r.domain}:${r.title.toLowerCase()}`));
    const existingTasks = new Set(listTasks().map((t) => t.title.toLowerCase()));
    const existingGoals = new Set(listGoals().map((g) => g.title.toLowerCase()));

    let importedResources = 0;
    let importedTasks = 0;
    let importedGoals = 0;

    if (body.settings && typeof body.settings === "object") {
      updateWorkspaceSettings(pickAllowedSettingsPatch(body.settings));
    }

    if (Array.isArray(body.resources)) {
      for (const r of body.resources.slice(0, 500)) {
        const domain = String(r.domain ?? "") as ResourceDomain;
        const title = sanitizeText(r.title, 160);
        if (!VALID_DOMAINS.has(domain) || !title) continue;
        if (existingTitles.has(`${domain}:${title.toLowerCase()}`)) continue;
        let safeUrl = "";
        let safeUri = "";
        let safePath = "";
        try {
          safeUrl = r.url ? validateSafeUrl(r.url, true) : "";
          safeUri = r.launchUri ? validateLaunchUri(r.launchUri) : "";
          safePath = r.localPath ? validateLocalPath(r.localPath) : "";
        } catch {
          continue; // skip malformed/unsafe external URLs in untrusted snapshots
        }
        const status =
          typeof r.status === "string" && ALLOWED_RESOURCE_STATUSES.has(r.status) ? r.status : "active";

        createResource({
          domain,
          title,
          subtitle: sanitizeText(r.subtitle, 280),
          url: safeUrl,
          localPath: safePath,
          launchUri: safeUri,
          status: status as "active",
          isPinned: Boolean(r.isPinned),
          isFavorite: Boolean(r.isFavorite),
          tags: Array.isArray(r.tags) ? r.tags.slice(0, 15).map((t) => sanitizeText(t, 40)).filter(Boolean) : [],
          notes: sanitizeText(r.notes, 4000),
          accentColor:
            typeof r.accentColor === "string" && /^#[0-9A-Fa-f]{6}$/.test(r.accentColor) ? r.accentColor : "#A855F7",
          metadata: typeof r.metadata === "object" && r.metadata !== null && !Array.isArray(r.metadata) ? (r.metadata as Record<string, never>) : {},
        });
        importedResources++;
      }
    }

    if (Array.isArray(body.goals)) {
      for (const g of body.goals.slice(0, 200)) {
        const title = sanitizeText(g.title, 160);
        if (!title || existingGoals.has(title.toLowerCase())) continue;
        createGoal({
          title,
          category: sanitizeText(g.category, 60) || "Personal",
          targetValue: Number.isFinite(Number(g.targetValue)) ? Math.max(1, Math.min(1_000_000, Number(g.targetValue))) : 100,
          currentValue: Number.isFinite(Number(g.currentValue)) ? Math.max(0, Math.min(1_000_000, Number(g.currentValue))) : 0,
          unit: sanitizeText(g.unit, 20) || "%",
          deadline: typeof g.deadline === "string" && /^\d{4}-\d{2}-\d{2}$/.test(g.deadline) ? g.deadline : null,
        });
        importedGoals++;
      }
    }

    if (Array.isArray(body.tasks)) {
      for (const t of body.tasks.slice(0, 500)) {
        const title = sanitizeText(t.title, 180);
        if (!title || existingTasks.has(title.toLowerCase())) continue;
        const status = typeof t.status === "string" && ALLOWED_TASK_STATUSES.has(t.status) ? t.status : "inbox";
        const priority = typeof t.priority === "string" && ALLOWED_TASK_PRIORITIES.has(t.priority) ? t.priority : "P2";
        createTask({
          title,
          description: sanitizeText(t.description, 1200),
          status: status as "inbox",
          priority: priority as "P2",
          dueDate: typeof t.dueDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t.dueDate) ? t.dueDate : null,
          tags: Array.isArray(t.tags) ? t.tags.slice(0, 12).map((tag) => sanitizeText(tag, 40)).filter(Boolean) : [],
        });
        importedTasks++;
      }
    }

    return NextResponse.json({ importedResources, importedTasks, importedGoals });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Failed to import snapshot.") },
      { status: 400 }
    );
  }
}
