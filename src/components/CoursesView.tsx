"use client";

import React from "react";
import { ArrowUpRight, GraduationCap, ShieldCheck } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";
import { ResourceCard } from "./ResourceCard";
import { Badge, Button, PageHeader, ProgressBar } from "./ui/primitives";
import { Interactive3DCard } from "./ui/Interactive3DCard";
import { TradingCard3D } from "./ui/TradingCard3D";

const CURATED_COURSE_MODULES = [
  {
    title: "Structured Syllabus Engine",
    subtitle: "Module-by-module completion rings with visual milestone tracking",
    pill: "STUDY",
    badge: "TRACK",
    tags: ["#syllabus", "#milestones", "READY"],
    href: "/workspace/goals",
  },
  {
    title: "AI Note Synthesizer",
    subtitle: "Summarize PDFs, docs, and study notes privately inside AI Studio",
    pill: "NOTES",
    badge: "LOCAL",
    tags: ["#notes", "#0-keys", "VERIFIED"],
    href: "/workspace/ai",
  },
  {
    title: "Deep-Work Lab Planner",
    subtitle: "Coordinate study sprints across your AKI calendar and focus timer",
    pill: "LABS",
    badge: "SYNC",
    tags: ["#planner", "#focus", "CORE"],
    href: "/workspace/calendar",
  },
];

export function CoursesView() {
  const { resources, launchResource, togglePinResource, notify } = useWorkspace();

  const courses = resources.filter((r) => r.domain === "online_course");
  const learning = resources.filter((r) => r.domain === "learning_resource");

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Learning"
        title="Courses & Knowledge"
        description="Structured learning tracks, lesson completion milestones, and curated technical references."
        actions={
          <Badge tone="accent">
            <ShieldCheck className="h-3 w-3" /> Official Learning Hub
          </Badge>
        }
      />

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-4 w-4 text-[var(--accent-cyan)]" />
          <h2 className="type-section">Active Courses &amp; Capabilities</h2>
        </div>

        {courses.length === 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {CURATED_COURSE_MODULES.map((m, idx) => (
              <TradingCard3D
                key={m.title}
                title={m.title}
                subtitle={m.subtitle}
                pillTag={m.pill}
                badgeText={m.badge}
                monogram={m.title.slice(0, 2).toUpperCase()}
                heroStat="100%"
                heroStatLabel="LEARNING ENGINE"
                segmentsFilled={5}
                highlights={m.tags}
                metaLeft="Courses Hub"
                metaRight="CORE MODULE"
                statTiles={[
                  { label: "TRACK", value: "CURATED" },
                  { label: "NOTES", value: "AI SYNCED" },
                  { label: "STORAGE", value: "SQLITE WAL" },
                  { label: "TIER", value: idx === 0 ? "FLAGSHIP" : "CORE" },
                ]}
                ctaLabel="EXPLORE"
                href={m.href}
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {courses.map((c) => {
              const done = c.metadata.lessonsCompleted ?? 0;
              const total = c.metadata.lessonsTotal ?? 1;
              const pct = Math.min(100, Math.round((done / total) * 100));
              return (
                <Interactive3DCard key={c.id} accentColor="#A855F7" tiltStrength={7} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Badge tone="cyan">{c.metadata.provider || "Course"}</Badge>
                      <h3 className="mt-2 type-card text-base">{c.title}</h3>
                      <p className="mt-1 type-support">{c.subtitle}</p>
                    </div>
                    <span className="font-mono-tech text-sm font-bold text-[var(--accent-cyan)]">{pct}%</span>
                  </div>

                  <div className="mt-4">
                    <ProgressBar value={pct} tone="cyan" label={`${c.title} progress`} />
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                    <span className="font-mono-tech text-xs text-[var(--text-primary)]">
                      {done} / {total} lessons
                    </span>

                    {c.url && (
                      <Button
                        variant="secondary"
                        size="sm"
                        rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
                        onClick={() => void launchResource(c, "web")}
                      >
                        Open Course
                      </Button>
                    )}
                  </div>
                </Interactive3DCard>
              );
            })}
          </div>
        )}
      </section>

      {learning.length > 0 && (
        <section className="space-y-4">
          <h2 className="type-section">Reference &amp; Learning Resources</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {learning.map((item) => (
              <ResourceCard
                key={item.id}
                item={item}
                onLaunch={launchResource}
                onTogglePin={togglePinResource}
                onNotify={notify}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
