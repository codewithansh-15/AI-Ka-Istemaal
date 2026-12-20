"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  BarChart3,
  Bookmark,
  Calendar,
  CheckCircle2,
  Command,
  Compass,
  FolderGit2,
  Gamepad2,
  Globe,
  GraduationCap,
  Lock,
  Plus,
  Search,
  Settings,
  Shield,
  Sparkles,
  Target,
  UserCheck,
  X,
} from "lucide-react";
import { CalendarEventItem, DOMAIN_CATALOG, GoalItem, ResourceItem, TaskItem } from "@/lib/types";
import { modalBackdropVariants, modalPanelVariants } from "@/lib/motion";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  resources: ResourceItem[];
  tasks: TaskItem[];
  goals: GoalItem[];
  calendarEvents: CalendarEventItem[];
  onNavigatePath: (href: string) => void;
  onLaunchResource: (item: ResourceItem, mode?: "web" | "uri" | "folder") => void;
  onOpenNewModal?: () => void;
}

interface PaletteEntry {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  kind: "action" | "resource" | "task" | "goal" | "event";
  resource?: ResourceItem;
  action?: () => void;
}

export function CommandPalette({
  open,
  onClose,
  resources,
  tasks,
  goals,
  calendarEvents,
  onNavigatePath,
  onLaunchResource,
  onOpenNewModal,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
    }
  }, [open]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const q = query.trim().toLowerCase();

    const quickActions: PaletteEntry[] = [
      {
        id: "act-ai-studio",
        title: "AI Command Studio",
        subtitle: "Multi-turn AI reasoning, tools, files, voice & persistent memory",
        badge: "AI",
        kind: "action",
        action: () => {
          onNavigatePath("/workspace/ai");
          onClose();
        },
      },
      {
        id: "act-overview",
        title: "Overview Dashboard",
        subtitle: "Quick access, activity, active projects, learning & productivity",
        badge: "Route",
        kind: "action",
        action: () => {
          onNavigatePath("/workspace");
          onClose();
        },
      },
      {
        id: "act-apps",
        title: "My Apps",
        subtitle: "Application launcher, dev tools & productivity tools",
        badge: "Route",
        kind: "action",
        action: () => {
          onNavigatePath("/workspace/apps");
          onClose();
        },
      },
      {
        id: "act-websites",
        title: "Websites",
        subtitle: "Curated website portals & references",
        badge: "Route",
        kind: "action",
        action: () => {
          onNavigatePath("/workspace/websites");
          onClose();
        },
      },
      {
        id: "act-projects",
        title: "Projects",
        subtitle: "Kanban, progress tracking, milestones & IDE launchers",
        badge: "Route",
        kind: "action",
        action: () => {
          onNavigatePath("/workspace/projects");
          onClose();
        },
      },
      {
        id: "act-games",
        title: "Games",
        subtitle: "PC titles, browser games & quick-launch platforms",
        badge: "Route",
        kind: "action",
        action: () => {
          onNavigatePath("/workspace/games");
          onClose();
        },
      },
      {
        id: "act-courses",
        title: "Courses",
        subtitle: "Online courses, modules & learning progress",
        badge: "Route",
        kind: "action",
        action: () => {
          onNavigatePath("/workspace/courses");
          onClose();
        },
      },
      {
        id: "act-social",
        title: "Social Hub",
        subtitle: "Managed accounts, handles & encrypted session vault",
        badge: "Route",
        kind: "action",
        action: () => {
          onNavigatePath("/workspace/social");
          onClose();
        },
      },
      {
        id: "act-tasks",
        title: "Tasks",
        subtitle: "Execution queue, priorities & focus checklists",
        badge: "Route",
        kind: "action",
        action: () => {
          onNavigatePath("/workspace/tasks");
          onClose();
        },
      },
      {
        id: "act-calendar",
        title: "Calendar",
        subtitle: "Scheduled deep work, learning blocks & deadlines",
        badge: "Route",
        kind: "action",
        action: () => {
          onNavigatePath("/workspace/calendar");
          onClose();
        },
      },
      {
        id: "act-goals",
        title: "Goals",
        subtitle: "Strategic milestones & progress bars",
        badge: "Route",
        kind: "action",
        action: () => {
          onNavigatePath("/workspace/goals");
          onClose();
        },
      },
      {
        id: "act-analytics",
        title: "Analytics",
        subtitle: "Usage telemetry, focus hours & resource breakdown",
        badge: "Route",
        kind: "action",
        action: () => {
          onNavigatePath("/workspace/analytics");
          onClose();
        },
      },
      {
        id: "act-account",
        title: "Account & Auth",
        subtitle: "Session identity, MFA passkeys & API token access",
        badge: "Account",
        kind: "action",
        action: () => {
          onNavigatePath("/workspace/account");
          onClose();
        },
      },
      {
        id: "act-security",
        title: "Security & Engineering Matrix",
        subtitle: "85+ readiness controls, API keys, audit logs & Trash recovery",
        badge: "Security",
        kind: "action",
        action: () => {
          onNavigatePath("/workspace/security");
          onClose();
        },
      },
      {
        id: "act-settings",
        title: "Settings & Brand Studio",
        subtitle: "Workspace preferences, JSON backup & 8 AKI logo variations",
        badge: "Settings",
        kind: "action",
        action: () => {
          onNavigatePath("/workspace/settings");
          onClose();
        },
      },
    ];

    const resEntries: PaletteEntry[] = resources.map((r) => {
      const domainLabel = DOMAIN_CATALOG.find((d) => d.id === r.domain)?.shortLabel ?? r.domain;
      return {
        id: r.id,
        title: r.title,
        subtitle: r.subtitle || r.url || r.localPath || "Saved item",
        badge: domainLabel,
        kind: "resource",
        resource: r,
        action: () => {
          void onLaunchResource(r);
          onClose();
        },
      };
    });

    const taskEntries: PaletteEntry[] = tasks.map((t) => ({
      id: t.id,
      title: t.title,
      subtitle: `${t.priority} • ${t.status.replace("_", " ")}`,
      badge: "Task",
      kind: "task",
      action: () => {
        onNavigatePath("/workspace/tasks");
        onClose();
      },
    }));

    const goalEntries: PaletteEntry[] = goals.map((g) => ({
      id: g.id,
      title: g.title,
      subtitle: `${g.currentValue}/${g.targetValue} ${g.unit} (${g.category})`,
      badge: "Goal",
      kind: "goal",
      action: () => {
        onNavigatePath("/workspace/goals");
        onClose();
      },
    }));

    const eventEntries: PaletteEntry[] = calendarEvents.map((ev) => ({
      id: ev.id,
      title: ev.title,
      subtitle: `${ev.eventDate} • ${ev.startTime}–${ev.endTime}`,
      badge: "Event",
      kind: "event",
      action: () => {
        onNavigatePath("/workspace/calendar");
        onClose();
      },
    }));

    const all = [...resEntries, ...taskEntries, ...goalEntries, ...eventEntries, ...quickActions];
    if (!q) return [...quickActions.slice(0, 4), ...resEntries.slice(0, 7)];

    return all
      .filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.subtitle.toLowerCase().includes(q) ||
          e.badge.toLowerCase().includes(q) ||
          (e.resource?.tags.some((t) => t.toLowerCase().includes(q)) ?? false)
      )
      .slice(0, 14);
  }, [query, resources, tasks, goals, calendarEvents, onClose, onNavigatePath, onLaunchResource, onOpenNewModal]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (entries.length ? (prev + 1) % entries.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) => (entries.length ? (prev - 1 + entries.length) % entries.length : 0));
      } else if (e.key === "Enter" && entries[activeIndex]?.action) {
        e.preventDefault();
        entries[activeIndex].action?.();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, entries, activeIndex, onClose]);

  const renderIcon = (entry: PaletteEntry) => {
    if (entry.id === "act-new") return <Plus className="h-4 w-4 text-[var(--accent-cyan)]" />;
    if (entry.id === "act-ai-studio") return <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" />;
    if (entry.id === "act-security") return <Shield className="h-4 w-4 text-[var(--accent-lavender)]" />;
    if (entry.id === "act-settings") return <Settings className="h-4 w-4 text-[var(--text-secondary)]" />;
    if (entry.id === "act-analytics") return <BarChart3 className="h-4 w-4 text-[var(--accent-cyan)]" />;
    if (entry.id === "act-account") return <UserCheck className="h-4 w-4 text-[var(--accent-primary)]" />;
    if (entry.id === "act-games") return <Gamepad2 className="h-4 w-4 text-[var(--accent-lavender)]" />;
    if (entry.id === "act-courses") return <GraduationCap className="h-4 w-4 text-[var(--accent-cyan)]" />;
    if (entry.id === "act-social") return <Lock className="h-4 w-4 text-[var(--accent-lavender)]" />;
    if (entry.id === "act-tasks") return <CheckCircle2 className="h-4 w-4 text-[var(--accent-primary)]" />;
    if (entry.kind === "task") return <CheckCircle2 className="h-4 w-4 text-[var(--accent-cyan)]" />;
    if (entry.kind === "goal") return <Target className="h-4 w-4 text-[var(--accent-lavender)]" />;
    if (entry.kind === "event") return <Calendar className="h-4 w-4 text-[var(--accent-primary)]" />;
    const d = entry.resource?.domain;
    if (d === "software_project") return <FolderGit2 className="h-4 w-4 text-[var(--accent-primary)]" />;
    if (d === "website") return <Globe className="h-4 w-4 text-[var(--accent-cyan)]" />;
    if (d === "bookmark") return <Bookmark className="h-4 w-4 text-[var(--accent-cyan)]" />;
    if (d === "browser_game" || d === "pc_game") return <Gamepad2 className="h-4 w-4 text-[var(--accent-lavender)]" />;
    if (d === "online_course" || d === "learning_resource") return <GraduationCap className="h-4 w-4 text-[var(--accent-cyan)]" />;
    if (d === "social_account") return <Lock className="h-4 w-4 text-[var(--accent-lavender)]" />;
    return <Compass className="h-4 w-4 text-[var(--accent-primary)]" />;
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[12vh] backdrop-blur-sm"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Global Command Search"
        >
          <motion.div
            variants={modalPanelVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="aki-glass-panel w-full max-w-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
              <Search className="h-4 w-4 text-[var(--accent-primary)]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search apps, sites, projects, tasks, events, or jump..."
                className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close command palette"
                className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[52vh] overflow-y-auto p-2">
              {entries.length === 0 ? (
                <div className="py-10 text-center text-sm text-[var(--text-secondary)]">
                  No results for &ldquo;{query}&rdquo;.
                </div>
              ) : (
                entries.map((entry, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => entry.action?.()}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                        active
                          ? "border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/14"
                          : "border-transparent hover:bg-[var(--bg-elevated)]/60"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
                          {renderIcon(entry)}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-[var(--text-primary)]">{entry.title}</div>
                          <div className="truncate text-xs text-[var(--text-secondary)]">{entry.subtitle}</div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-2 py-0.5 font-mono-tech text-[10px] text-[var(--text-secondary)]">
                          {entry.badge}
                        </span>
                        {entry.kind === "resource" && <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent-primary)]" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/75 px-4 py-2 font-mono-tech text-[11px] text-[var(--text-muted)]">
              <div className="flex items-center gap-4">
                <span>↑↓ Navigate</span>
                <span>↵ Open</span>
                <span>Esc Close</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                <Command className="h-3 w-3" /> K
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
