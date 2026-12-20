"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  FolderGit2,
  Gamepad2,
  GraduationCap,
  Rocket,
  Sparkles,
  Target,
} from "lucide-react";
import { motion } from "motion/react";
import { DOMAIN_CATALOG } from "@/lib/types";
import { useWorkspace } from "./WorkspaceContext";
import { FocusTimerWidget } from "./FocusTimerWidget";
import { Badge, Button, Card, ProgressBar } from "./ui/primitives";
import { Interactive3DCard } from "./ui/Interactive3DCard";
import { AnimatedStatNumber } from "./ui/FuturisticEffectsLayer";
import { MOTION_EASE } from "@/lib/motion";

export function OverviewHub() {
  const {
    settings,
    resources,
    tasks,
    goals,
    analytics,
    activity,
    launchResource,
    updateTaskItem,
    logFocusSession,
  } = useWorkspace();

  const pinned = resources.filter((r) => r.isPinned).slice(0, 4);
  const projects = resources.filter((r) => r.domain === "software_project").slice(0, 3);
  const courses = resources.filter((r) => r.domain === "online_course").slice(0, 3);
  const games = resources.filter((r) => r.domain === "browser_game" || r.domain === "pc_game").slice(0, 4);
  const openTasks = tasks.filter((t) => t.status !== "done").slice(0, 5);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-10">
      {/* Warm, Clean Website Welcome Banner */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, ease: MOTION_EASE }}
        className="aki-surface relative overflow-hidden p-6 sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full blur-[90px]"
          style={{ background: "radial-gradient(circle, rgba(168,85,247,0.24), rgba(230,211,184,0.14), transparent)" }}
        />
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#9333EA]/15 px-3 py-1 text-xs font-medium text-[var(--accent-primary)]">
              Personal Digital Hub
            </span>
            <h1 className="mt-3 type-page sm:text-3xl">
              {greeting}, {settings.displayName}
            </h1>
            <p className="mt-1.5 max-w-xl type-body">{settings.tagline}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/workspace/calendar">
              <Button variant="outline" size="md" className="rounded-full">
                Open Calendar
              </Button>
            </Link>
            <Link href="/workspace/ai">
              <Button
                size="md"
                className="aki-liquid-btn rounded-full bg-gradient-to-r from-[#7C3AED] via-[#9333EA] to-[#A855F7] border border-[#E6D3B8]/30 text-[#FAF5EE] font-semibold"
                leftIcon={<Sparkles className="h-4 w-4" />}
              >
                Launch AI Studio
              </Button>
            </Link>
          </div>
        </div>

        {/* Logo Purple & Warm Beige 3D Animated Summary Cards */}
        <div className="relative mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          <Interactive3DCard accentColor="#A855F7" tiltStrength={8} className="rounded-2xl border border-[#A855F7]/25 bg-[#9333EA]/[0.09] p-4">
            <div className="text-xs text-[var(--text-secondary)]">Saved Items</div>
            <div className="mt-1 font-heading text-2xl font-extrabold text-[var(--accent-primary)] aki-3d-pop">
              <AnimatedStatNumber value={analytics.totalResources} />
            </div>
          </Interactive3DCard>
          <Interactive3DCard accentColor="#B08D63" tiltStrength={8} className="rounded-2xl border border-[#D6BFA3]/30 bg-[#E6D3B8]/[0.1] p-4">
            <div className="text-xs text-[var(--text-secondary)]">Total Launches</div>
            <div className="mt-1 font-heading text-2xl font-extrabold text-[var(--accent-cyan)] aki-3d-pop">
              <AnimatedStatNumber value={analytics.totalLaunches} />
            </div>
          </Interactive3DCard>
          <Interactive3DCard accentColor="#C084FC" tiltStrength={8} className="rounded-2xl border border-[#C084FC]/25 bg-[#C084FC]/[0.09] p-4">
            <div className="text-xs text-[var(--text-secondary)]">Focus Logged</div>
            <div className="mt-1 font-heading text-2xl font-extrabold text-[var(--accent-lavender)] aki-3d-pop">
              <AnimatedStatNumber value={analytics.totalFocusMinutes / 60} decimals={1} suffix="h" />
            </div>
          </Interactive3DCard>
          <Interactive3DCard accentColor="#B08D63" tiltStrength={8} className="rounded-2xl border border-[#D6BFA3]/30 bg-[#E6D3B8]/[0.1] p-4">
            <div className="text-xs text-[var(--text-secondary)]">Course Progress</div>
            <div className="mt-1 font-heading text-2xl font-extrabold text-[var(--accent-cyan)] aki-3d-pop">
              <AnimatedStatNumber value={analytics.avgCourseProgress} suffix="%" />
            </div>
          </Interactive3DCard>
        </div>
      </motion.section>

      {/* Quick Access */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Rocket className="h-4 w-4 text-[var(--accent-primary)]" />
            <h2 className="type-section">Quick Access</h2>
          </div>
          <Link href="/workspace/apps" className="text-xs font-medium text-[var(--accent-primary)] hover:underline">
            Browse all apps &amp; sites →
          </Link>
        </div>

        {pinned.length === 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: "AI Command Studio", sub: "Multi-turn local reasoning & tools", tag: "NEURAL", href: "/workspace/ai" },
              { title: "Apps & Web Deck", sub: "Curated web apps & daily portals", tag: "APPS", href: "/workspace/apps" },
              { title: "Security & Vault", sub: "AES-256-GCM & readiness matrix", tag: "SHIELD", href: "/workspace/security" },
              { title: "Usage Analytics", sub: "Real-time WAL & focus telemetry", tag: "METRICS", href: "/workspace/analytics" },
            ].map((mod) => (
              <Interactive3DCard key={mod.title} accentColor="#A855F7" tiltStrength={10} className="p-0">
                <Link
                  href={mod.href}
                  className="flex h-full w-full items-center justify-between gap-3 p-4 text-left"
                  style={{ transformStyle: "preserve-3d" }}
                >
                  <div className="min-w-0 aki-3d-pop-sm">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full shrink-0 bg-[var(--accent-primary)] shadow-[0_0_8px_var(--accent-primary)]" />
                      <span className="type-meta uppercase tracking-wider truncate">{mod.tag}</span>
                    </div>
                    <div className="mt-1.5 truncate type-card aki-3d-pop">{mod.title}</div>
                    <div className="truncate text-xs text-[var(--text-secondary)]">{mod.sub}</div>
                  </div>
                  <span className="aki-3d-pop-lg flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--accent-primary)] shadow-md">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </Link>
              </Interactive3DCard>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {pinned.map((item) => {
              const label = DOMAIN_CATALOG.find((d) => d.id === item.domain)?.shortLabel ?? item.domain;
              return (
                <Interactive3DCard key={item.id} accentColor="#A855F7" tiltStrength={10} className="p-0">
                  <button
                    type="button"
                    onClick={() => void launchResource(item, item.launchUri && !item.url ? "uri" : "web")}
                    className="flex h-full w-full items-center justify-between gap-3 p-4 text-left cursor-pointer"
                    style={{ transformStyle: "preserve-3d" }}
                  >
                    <div className="min-w-0 aki-3d-pop-sm">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full shrink-0 bg-[var(--accent-primary)] shadow-[0_0_8px_var(--accent-primary)]" />
                        <span className="type-meta uppercase tracking-wider truncate">{label}</span>
                      </div>
                      <div className="mt-1.5 truncate type-card aki-3d-pop">{item.title}</div>
                      <div className="truncate text-xs text-[var(--text-secondary)]">{item.subtitle}</div>
                    </div>
                    <span className="aki-3d-pop-lg flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--accent-primary)] shadow-md">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </button>
                </Interactive3DCard>
              );
            })}
          </div>
        )}
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-8">
          {/* Active Projects */}
          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderGit2 className="h-4 w-4 text-[var(--accent-primary)]" />
                <h2 className="type-section">Active Projects</h2>
              </div>
              <Link href="/workspace/projects" className="text-xs text-[var(--accent-primary)] hover:underline">
                View all →
              </Link>
            </div>
            {projects.length === 0 ? (
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
                {[
                  { title: "Spatial UI Engine", desc: "Next.js 16 + Three.js + GSAP 60FPS layer", stack: "Next.js • WebGL", pct: 100 },
                  { title: "Zero-Key AI Kernel", desc: "Deterministic intent & memory engine", stack: "TypeScript • SSE", pct: 100 },
                  { title: "Zero-Trust WAL Core", desc: "SQLite WAL + AES-256-GCM vault cipher", stack: "SQLite • Crypto", pct: 100 },
                ].map((arch) => (
                  <div
                    key={arch.title}
                    className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate type-card">{arch.title}</span>
                        <span className="font-mono-tech text-xs text-[var(--accent-primary)]">{arch.pct}%</span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">{arch.desc}</p>
                      <div className="mt-3">
                        <ProgressBar value={arch.pct} label={arch.title} />
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                      <span className="type-meta truncate">{arch.stack}</span>
                      <Link
                        href="/workspace/projects"
                        className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
                      >
                        Inspect
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
                {projects.map((p) => {
                  const pct = p.metadata.progress ?? 0;
                  return (
                    <div
                      key={p.id}
                      className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 p-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate type-card">{p.title}</span>
                          <span className="font-mono-tech text-xs text-[var(--accent-primary)]">{pct}%</span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">{p.subtitle}</p>
                        <div className="mt-3">
                          <ProgressBar value={pct} label={`${p.title} progress`} />
                        </div>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                        <span className="type-meta truncate">{(p.metadata.stack ?? []).slice(0, 2).join(" • ")}</span>
                        <button
                          type="button"
                          onClick={() => void launchResource(p, p.launchUri ? "uri" : "web")}
                          className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                        >
                          Open
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Tasks */}
            <Card className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[var(--accent-cyan)]" />
                  <h2 className="type-section">Today&apos;s Tasks</h2>
                </div>
                <Link href="/workspace/tasks" className="text-xs text-[var(--accent-cyan)] hover:underline">
                  All tasks →
                </Link>
              </div>
              <div className="divide-y divide-[var(--border-subtle)]">
                {openTasks.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[var(--text-secondary)]">All tasks completed.</p>
                ) : (
                  openTasks.map((t) => (
                    <div key={t.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => void updateTaskItem(t.id, { status: "done" })}
                          aria-label={`Complete ${t.title}`}
                          className="mt-0.5 h-4 w-4 shrink-0 rounded-full border border-[var(--accent-cyan)]/50 hover:bg-[var(--accent-cyan)]/25 transition cursor-pointer"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium">{t.title}</div>
                          {t.dueDate && <div className="type-meta mt-0.5">Due {t.dueDate}</div>}
                        </div>
                      </div>
                      <Badge tone={t.priority === "P1" ? "cyan" : "neutral"}>{t.priority}</Badge>
                    </div>
                  ))
                )}
              </div>
            </Card>

            {/* Courses */}
            <Card className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-[var(--accent-primary)]" />
                  <h2 className="type-section">Learning Progress</h2>
                </div>
                <Link href="/workspace/courses" className="text-xs text-[var(--accent-primary)] hover:underline">
                  Courses →
                </Link>
              </div>
              <div className="space-y-4">
                {courses.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--text-secondary)]">No courses tracked yet.</p>
                ) : (
                  courses.map((c) => {
                    const done = c.metadata.lessonsCompleted ?? 0;
                    const total = c.metadata.lessonsTotal ?? 1;
                    const pct = Math.min(100, Math.round((done / total) * 100));
                    return (
                      <div key={c.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-medium">{c.title}</span>
                          <span className="font-mono-tech text-[var(--accent-primary)]">{pct}%</span>
                        </div>
                        <ProgressBar value={pct} tone="cyan" label={c.title} />
                        <div className="flex items-center justify-between type-meta">
                          <span>{c.metadata.provider || "Course"}</span>
                          <span>
                            {done}/{total} lessons
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </Card>
          </div>

          {/* Games */}
          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Gamepad2 className="h-4 w-4 text-[var(--accent-lavender)]" />
                <h2 className="type-section">Games</h2>
              </div>
              <Link href="/workspace/games" className="text-xs text-[var(--accent-lavender)] hover:underline">
                Full library →
              </Link>
            </div>
            {games.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-secondary)]">No games added yet.</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {games.map((g) => (
                  <div
                    key={g.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{g.title}</div>
                      <div className="type-meta">
                        {g.metadata.platform || "Browser"} • {g.metadata.playtimeHours ?? 0}h
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="rounded-full"
                      onClick={() => void launchResource(g, g.launchUri ? "uri" : "web")}
                    >
                      Play
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Sidebar Column */}
        <div className="space-y-6 xl:col-span-4">
          <FocusTimerWidget onLogSession={logFocusSession} />

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-[var(--accent-cyan)]" />
                <h2 className="type-section">Goals</h2>
              </div>
              <Link href="/workspace/goals" className="text-xs text-[var(--accent-cyan)] hover:underline">
                All goals →
              </Link>
            </div>
            <div className="space-y-3.5">
              {goals.slice(0, 3).map((g) => {
                const pct = Math.min(100, Math.round((g.currentValue / Math.max(1, g.targetValue)) * 100));
                return (
                  <div key={g.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate">{g.title}</span>
                      <span className="font-mono-tech text-[var(--accent-cyan)]">{pct}%</span>
                    </div>
                    <ProgressBar value={pct} tone="cyan" label={g.title} />
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 type-section">Recent Activity</h2>
            <div className="divide-y divide-[var(--border-subtle)] max-h-64 overflow-y-auto pr-1">
              {activity.slice(0, 7).map((act) => (
                <div key={act.id} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0 text-xs">
                  <div className="min-w-0">
                    <div className="truncate">{act.title}</div>
                    <div className="type-meta uppercase">{act.eventType}</div>
                  </div>
                  <span className="shrink-0 type-meta">
                    {new Date(act.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
