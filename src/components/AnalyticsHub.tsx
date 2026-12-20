"use client";

import React from "react";
import { motion } from "motion/react";
import { Activity, BarChart3, Clock, Flame, Layers, Trophy } from "lucide-react";
import { ActivityLog, AnalyticsSummary } from "@/lib/types";
import { PageHeader } from "./ui/primitives";
import { Interactive3DCard } from "./ui/Interactive3DCard";
import { AnimatedStatNumber } from "./ui/FuturisticEffectsLayer";
import { MOTION_EASE } from "@/lib/motion";

interface AnalyticsHubProps {
  analytics: AnalyticsSummary | null;
  activity: ActivityLog[];
}

export function AnalyticsHub({ analytics, activity }: AnalyticsHubProps) {
  if (!analytics) {
    return <div className="aki-surface p-8 text-center text-sm text-[#939FB3]">Loading telemetry...</div>;
  }

  const maxFocus = Math.max(30, ...analytics.weeklyActivity.map((d) => d.focusMinutes));
  const maxLaunches = Math.max(1, ...analytics.domainBreakdown.map((d) => d.launches));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Telemetry"
        title="Personal Analytics"
        description="Real usage telemetry computed from your SQLite launch logs, focus sprints, tasks, and courses."
      />

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Interactive3DCard accentColor="#A855F7" tiltStrength={8} className="p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Total Launches</span>
            <Flame className="h-4 w-4 text-[var(--accent-primary)]" />
          </div>
          <div className="mt-2 font-heading text-3xl font-extrabold text-[var(--text-primary)] aki-3d-pop">
            <AnimatedStatNumber value={analytics.totalLaunches} />
          </div>
          <div className="mt-1 font-mono-tech text-[11px] text-[var(--accent-cyan)]">Across {analytics.totalResources} assets</div>
        </Interactive3DCard>

        <Interactive3DCard accentColor="#B08D63" tiltStrength={8} className="p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Deep Focus Time</span>
            <Clock className="h-4 w-4 text-[var(--accent-cyan)]" />
          </div>
          <div className="mt-2 font-heading text-3xl font-extrabold text-[var(--text-primary)] aki-3d-pop">
            <AnimatedStatNumber value={analytics.totalFocusMinutes} suffix="m" />
          </div>
          <div className="mt-1 font-mono-tech text-[11px] text-[var(--text-secondary)]">
            {(analytics.totalFocusMinutes / 60).toFixed(1)} hours logged
          </div>
        </Interactive3DCard>

        <Interactive3DCard accentColor="#C084FC" tiltStrength={8} className="p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Tasks Shipped</span>
            <Trophy className="h-4 w-4 text-[var(--accent-lavender)]" />
          </div>
          <div className="mt-2 font-heading text-3xl font-extrabold text-[var(--text-primary)] aki-3d-pop">
            <AnimatedStatNumber value={analytics.completedTasks} />
          </div>
          <div className="mt-1 font-mono-tech text-[11px] text-[var(--accent-lavender)]">{analytics.activeTasks} active remaining</div>
        </Interactive3DCard>

        <Interactive3DCard accentColor="#7C3AED" tiltStrength={8} className="p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Course Mastery</span>
            <Layers className="h-4 w-4 text-[var(--accent-primary)]" />
          </div>
          <div className="mt-2 font-heading text-3xl font-extrabold text-[var(--text-primary)] aki-3d-pop">
            <AnimatedStatNumber value={analytics.avgCourseProgress} suffix="%" />
          </div>
          <div className="mt-1 font-mono-tech text-[11px] text-[var(--text-secondary)]">{analytics.activeGoals} active goals</div>
        </Interactive3DCard>
      </div>

      {/* 7-Day Focus & Launch Telemetry Animated SVG Chart + Domain Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="aki-surface p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[var(--accent-cyan)]" />
              <h2 className="font-heading text-base font-semibold text-[var(--text-primary)]">7-Day Focus & Activity</h2>
            </div>
            <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">Minutes / day</span>
          </div>

          <div className="mt-4">
            <svg viewBox="0 0 420 180" className="w-full h-48 overflow-visible" role="img" aria-label="Weekly focus chart">
              <defs>
                <linearGradient id="akiBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E6D3B8" />
                  <stop offset="50%" stopColor="#A855F7" />
                  <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.45" />
                </linearGradient>
              </defs>
              {[0, 0.5, 1].map((line) => {
                const y = 140 - line * 110;
                return (
                  <line
                    key={line}
                    x1="10"
                    y1={y}
                    x2="410"
                    y2={y}
                    stroke="rgba(230,211,184,0.08)"
                    strokeDasharray="4 4"
                  />
                );
              })}

              {analytics.weeklyActivity.map((d, idx) => {
                const barW = 34;
                const x = 22 + idx * 56;
                const h = Math.max(6, Math.round((d.focusMinutes / maxFocus) * 110));
                const y = 140 - h;
                return (
                  <g key={`${d.day}-${idx}`}>
                    <motion.rect
                      x={x}
                      width={barW}
                      rx="8"
                      fill="url(#akiBarGrad)"
                      initial={{ y: 140, height: 0 }}
                      animate={{ y, height: h }}
                      transition={{ duration: 0.55, delay: idx * 0.05, ease: MOTION_EASE }}
                    />
                    <text
                      x={x + barW / 2}
                      y={y - 6}
                      textAnchor="middle"
                      fill="#939FB3"
                      fontSize="10"
                      fontFamily="var(--font-mono), monospace"
                    >
                      {d.focusMinutes}m
                    </text>
                    <text
                      x={x + barW / 2}
                      y="164"
                      textAnchor="middle"
                      fill="#939FB3"
                      fontSize="11"
                      fontFamily="var(--font-mono), monospace"
                    >
                      {d.day}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="aki-surface p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[var(--accent-primary)]" />
              <h2 className="font-heading text-base font-semibold text-[var(--text-primary)]">Domain Usage Distribution</h2>
            </div>
            <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">Launches</span>
          </div>

          <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
            {analytics.domainBreakdown
              .filter((d) => d.count > 0)
              .sort((a, b) => b.launches - a.launches)
              .map((d, i) => {
                const pct = Math.max(6, Math.round((d.launches / maxLaunches) * 100));
                return (
                  <div key={d.domain} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--text-primary)]">
                        {d.label} <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">({d.count})</span>
                      </span>
                      <span className="font-mono-tech text-[var(--accent-cyan)]">{d.launches}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/8">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.55, delay: i * 0.04, ease: MOTION_EASE }}
                        className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] via-[#A855F7] to-[#E6D3B8]"
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {/* Most Launched & Full Audit Trail */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="aki-surface p-6">
          <h2 className="mb-4 font-heading text-base font-semibold text-[var(--text-primary)]">Top Launched Resources</h2>
          <div className="space-y-2.5">
            {analytics.topLaunched.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/75 px-4 py-2.5"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono-tech text-xs text-[var(--accent-primary)]">0{idx + 1}</span>
                  <div>
                    <div className="text-sm font-medium text-[var(--text-primary)]">{item.title}</div>
                    <div className="text-xs text-[var(--text-secondary)]">{item.subtitle}</div>
                  </div>
                </div>
                <span className="rounded-lg bg-[var(--accent-primary)]/15 px-2.5 py-1 font-mono-tech text-xs text-[var(--accent-cyan)]">
                  {item.launchCount}x
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="aki-surface p-6">
          <h2 className="mb-4 font-heading text-base font-semibold text-[var(--text-primary)]">Recent Event Stream</h2>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {activity.map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/65 px-3.5 py-2 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="rounded bg-[var(--accent-lavender)]/12 px-2 py-0.5 font-mono-tech text-[10px] uppercase text-[var(--accent-lavender)]">
                    {ev.eventType}
                  </span>
                  <span className="truncate text-[var(--text-primary)]">{ev.title}</span>
                </div>
                <span className="shrink-0 font-mono-tech text-[10px] text-[var(--text-secondary)]">
                  {new Date(ev.createdAt).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
