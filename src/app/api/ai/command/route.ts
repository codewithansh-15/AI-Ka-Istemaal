import { NextRequest, NextResponse } from "next/server";
import { getAnalyticsSummary, listCalendarEvents, listGoals, listResources, listTasks } from "@/lib/db";
import { checkRateLimit, rateLimitResponse, toSafeErrorMessage, verifyApiAuth, verifySameOrigin } from "@/lib/security";
import { sanitizeText } from "@/lib/validation";
import { evaluateSafeMath } from "@/lib/ai-tools";

interface AiActionItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  href: string;
  externalUrl?: string;
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const auth = verifyApiAuth(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const rl = checkRateLimit(request, "ai_command", 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const body = (await request.json()) as { query?: string };
    const rawQuery = sanitizeText(body.query ?? "", 240);
    const q = rawQuery.toLowerCase();

    const resources = listResources();
    const tasks = listTasks();
    const goals = listGoals();
    const events = listCalendarEvents();
    const analytics = getAnalyticsSummary();

    const openTasks = tasks.filter((t) => t.status !== "done");
    const p1Tasks = openTasks.filter((t) => t.priority === "P1");
    const activeProjects = resources.filter((r) => r.domain === "software_project");
    const courses = resources.filter((r) => r.domain === "online_course");

    // Intent 0: Instant Safe Math Calculation
    const math = evaluateSafeMath(rawQuery);
    if (math) {
      return NextResponse.json({
        intent: "safe_calculator",
        reply: `${math.expression} = ${math.formatted}`,
        actions: [
          {
            id: "act-ai-studio",
            title: "Open Full AI Command Studio",
            subtitle: "Continue multi-turn reasoning, files, voice & memory",
            badge: "AI Studio",
            href: "/workspace/ai",
          },
        ] satisfies AiActionItem[],
      });
    }

    // Intent 1: Workspace summary
    if (!q || q.includes("summarize") || q.includes("summary") || q.includes("status") || q.includes("overview")) {
      const topProject = activeProjects[0];
      const nextEv = events[0];
      return NextResponse.json({
        intent: "workspace_summary",
        reply: `You have ${analytics.totalResources} digital assets across 13 domains, ${openTasks.length} open tasks (${p1Tasks.length} critical P1), and ${(analytics.totalFocusMinutes / 60).toFixed(1)}h of deep focus logged. ${
          topProject ? `Lead project "${topProject.title}" is at ${topProject.metadata.progress ?? 0}%.` : ""
        }${nextEv ? ` Next scheduled block: ${nextEv.title} (${nextEv.eventDate} at ${nextEv.startTime}).` : ""}`,
        actions: [
          ...p1Tasks.slice(0, 2).map((t) => ({
            id: t.id,
            title: t.title,
            subtitle: `Priority ${t.priority} task`,
            badge: "Task",
            href: "/workspace/tasks",
          })),
          ...(topProject
            ? [
                {
                  id: topProject.id,
                  title: topProject.title,
                  subtitle: `${topProject.metadata.progress ?? 0}% complete`,
                  badge: "Project",
                  href: "/workspace/projects",
                },
              ]
            : []),
        ] satisfies AiActionItem[],
      });
    }

    // Intent 2: Focus recommendation
    if (q.includes("focus") || q.includes("next") || q.includes("recommend") || q.includes("should i")) {
      const topTask = p1Tasks[0] ?? openTasks[0];
      const topCourse = courses[0];
      const topGoal = goals.find((g) => g.status === "active");
      const actions: AiActionItem[] = [];
      if (topTask) {
        actions.push({
          id: topTask.id,
          title: topTask.title,
          subtitle: topTask.dueDate ? `Due ${topTask.dueDate}` : "Top open priority",
          badge: topTask.priority,
          href: "/workspace/tasks",
        });
      }
      if (topCourse) {
        const done = topCourse.metadata.lessonsCompleted ?? 0;
        const total = topCourse.metadata.lessonsTotal ?? 1;
        actions.push({
          id: topCourse.id,
          title: topCourse.title,
          subtitle: `${done}/${total} lessons complete`,
          badge: "Course",
          href: "/workspace/courses",
          externalUrl: topCourse.url || undefined,
        });
      }
      if (events[0]) {
        actions.push({
          id: events[0].id,
          title: events[0].title,
          subtitle: `${events[0].eventDate} • ${events[0].startTime}`,
          badge: "Calendar",
          href: "/workspace/calendar",
        });
      }

      return NextResponse.json({
        intent: "focus_recommendation",
        reply: topTask
          ? `Recommended next step: tackle "${topTask.title}" (${topTask.priority})${
              topGoal ? ` to advance "${topGoal.title}" (${Math.round((topGoal.currentValue / Math.max(1, topGoal.targetValue)) * 100)}%)` : ""
            }.`
          : "All tasks are clear—great time to start a 25m deep-work block or advance your active course.",
        actions,
      });
    }

    // Intent 3: Schedule / Calendar
    if (q.includes("schedule") || q.includes("calendar") || q.includes("event") || q.includes("today")) {
      return NextResponse.json({
        intent: "schedule_lookup",
        reply: `Found ${events.length} scheduled events in your calendar.`,
        actions: events.slice(0, 4).map((ev) => ({
          id: ev.id,
          title: ev.title,
          subtitle: `${ev.eventDate} • ${ev.startTime}–${ev.endTime}`,
          badge: ev.category,
          href: "/workspace/calendar",
        })),
      });
    }

    // Intent 4: Semantic keyword scoring across all resources, tasks & goals
    const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
    const scoredResources = resources
      .map((r) => {
        const haystack = `${r.title} ${r.subtitle} ${r.domain.replace("_", " ")} ${r.tags.join(" ")} ${r.notes}`.toLowerCase();
        let score = 0;
        if (haystack.includes(q)) score += 10;
        for (const tok of tokens) {
          if (r.title.toLowerCase().includes(tok)) score += 5;
          else if (haystack.includes(tok)) score += 2;
        }
        return { item: r, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || b.item.launchCount - a.item.launchCount)
      .slice(0, 4);

    const scoredTasks = tasks
      .filter((t) => tokens.some((tok) => `${t.title} ${t.description}`.toLowerCase().includes(tok)))
      .slice(0, 2);

    const actions: AiActionItem[] = [
      ...scoredResources.map(({ item }) => ({
        id: item.id,
        title: item.title,
        subtitle: item.subtitle || item.url || "Saved resource",
        badge: item.domain.replace("_", " "),
        href:
          item.domain === "software_project"
            ? "/workspace/projects"
            : item.domain === "browser_game" || item.domain === "pc_game"
              ? "/workspace/games"
              : item.domain === "online_course" || item.domain === "learning_resource"
                ? "/workspace/courses"
                : item.domain === "social_account"
                  ? "/workspace/social"
                  : item.domain === "website"
                    ? "/workspace/websites"
                    : item.domain === "bookmark" || item.domain === "digital_resource"
                      ? "/workspace/bookmarks"
                      : "/workspace/apps",
        externalUrl: item.url || undefined,
      })),
      ...scoredTasks.map((t) => ({
        id: t.id,
        title: t.title,
        subtitle: `${t.priority} • ${t.status.replace("_", " ")}`,
        badge: "Task",
        href: "/workspace/tasks",
      })),
    ];

    return NextResponse.json({
      intent: "semantic_search",
      reply:
        actions.length > 0
          ? `Matched ${actions.length} relevant item${actions.length === 1 ? "" : "s"} for "${rawQuery}".`
          : `No direct match for "${rawQuery}" yet — try "dev tools", "projects", "games", or "summarize my workspace".`,
      actions,
    });
  } catch (error) {
    return NextResponse.json(
      { error: toSafeErrorMessage(error, "Command failed") },
      { status: 400 }
    );
  }
}
