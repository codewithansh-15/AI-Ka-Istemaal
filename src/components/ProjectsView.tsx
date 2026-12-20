"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Circle, Copy, Cpu, FolderGit2, FolderOpen, Kanban, LayoutGrid, ShieldCheck } from "lucide-react";
import { ProjectMilestoneItem, ResourceItem } from "@/lib/types";
import { useWorkspace } from "./WorkspaceContext";
import { Badge, Button, PageHeader, ProgressBar, Tabs } from "./ui/primitives";
import { ShowcaseWindowCard3D } from "./ui/ShowcaseWindowCard3D";
import { Modal } from "./ui/overlays";

const KANBAN_LANES: Array<{ id: ResourceItem["status"]; label: string }> = [
  { id: "in_progress", label: "In Progress" },
  { id: "active", label: "Live / Active" },
  { id: "paused", label: "Paused" },
  { id: "completed", label: "Completed" },
];

const CORE_ARCHITECTURE_PILLARS = [
  {
    id: "pillar-spatial",
    title: "Spatial 3D Web Engine",
    description:
      "Next.js 16 App Router paired with Three.js WebGL shaders, GSAP ScrollTrigger choreography, and 60FPS interactive 3D surfaces.",
    urlLabel: "https://aki.os/architecture/spatial-engine",
    eyebrow: "FRONTEND ARCHITECTURE",
    headline: "Fluid 3D Depth & Motion",
    subtext: "Lenis smooth scrolling + GPU-accelerated specular glass.",
    tags: [
      { label: "Next.js 16", color: "#A855F7" },
      { label: "React 19", color: "#61DAFB" },
      { label: "Three.js", color: "#E6D3B8" },
      { label: "GSAP", color: "#34D399" },
    ],
    href: "/",
  },
  {
    id: "pillar-ai",
    title: "Zero-Key Local AI Kernel",
    description:
      "Self-contained multi-turn reasoning, SSE token streaming, contextual memory isolation, and document analysis with zero third-party keys.",
    urlLabel: "https://aki.os/architecture/neural-kernel",
    eyebrow: "INTELLIGENCE LAYER",
    headline: "Private On-Device Routing",
    subtext: "Deterministic intent engine backed directly by SQLite.",
    tags: [
      { label: "SSE Stream", color: "#C084FC" },
      { label: "Memory Layers", color: "#E6D3B8" },
      { label: "0 API Keys", color: "#34D399" },
      { label: "TypeScript", color: "#38BDF8" },
    ],
    href: "/workspace/ai",
  },
];

export function ProjectsView() {
  const { resources, tasks, launchResource, notify } = useWorkspace();

  const [view, setView] = useState<"grid" | "kanban">("grid");
  const [selectedProject, setSelectedProject] = useState<ResourceItem | null>(null);
  const [milestones, setMilestones] = useState<ProjectMilestoneItem[]>([]);

  useEffect(() => {
    if (!selectedProject) return;
    void fetch(`/api/workspace-extras?projectId=${encodeURIComponent(selectedProject.id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { milestones?: ProjectMilestoneItem[] } | null) => {
        if (d?.milestones) setMilestones(d.milestones);
      });
  }, [selectedProject]);

  const projects = resources.filter((r) => r.domain === "software_project");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Engineering Showcase"
        title="Software Projects"
        description="Official curated engineering portfolio, architecture pillars, and live execution milestones."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge tone="accent">
              <ShieldCheck className="h-3 w-3" /> Private Owner Backend
            </Badge>
            {projects.length > 0 && (
              <Tabs
                value={view}
                onChange={setView}
                items={[
                  { id: "grid", label: "Showcase", icon: <LayoutGrid className="h-3.5 w-3.5" /> },
                  { id: "kanban", label: "Stages", icon: <Kanban className="h-3.5 w-3.5" /> },
                ]}
              />
            )}
          </div>
        }
      />

      {projects.length === 0 ? (
        <div className="space-y-5">
          <div className="aki-glass-panel flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
            <div className="inline-flex items-center gap-2 font-mono-tech text-xs text-[var(--accent-cyan)]">
              <Cpu className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              CORE PLATFORM ARCHITECTURE • CURATED OWNER REPOSITORY
            </div>
            <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">OFFICIAL AKI RELEASE</span>
          </div>

          <div className="grid grid-cols-1 gap-7 lg:grid-cols-2">
            {CORE_ARCHITECTURE_PILLARS.map((p) => (
              <ShowcaseWindowCard3D
                key={p.id}
                variant="project"
                title={p.title}
                description={p.description}
                urlLabel={p.urlLabel}
                liveBadge="Core"
                statusLabel="Verified"
                statusTone="emerald"
                accentColor="#A855F7"
                previewEyebrow={p.eyebrow}
                previewHeadline={p.headline}
                previewSubtext={p.subtext}
                icon={<FolderGit2 className="h-5 w-5" />}
                tags={p.tags}
                primaryLabel="Explore Layer"
                primaryHref={p.href}
                secondaryLabel="3D Turn"
              />
            ))}
          </div>
        </div>
      ) : view === "kanban" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {KANBAN_LANES.map((lane) => {
            const laneProjects = projects.filter((p) => p.status === lane.id);
            return (
              <div key={lane.id} className="aki-surface flex flex-col gap-3 p-4">
                <div className="flex items-center justify-between border-b border-white/[0.07] pb-2.5">
                  <span className="type-card text-sm">{lane.label}</span>
                  <Badge>{laneProjects.length}</Badge>
                </div>
                <div className="space-y-3">
                  {laneProjects.length === 0 ? (
                    <p className="py-8 text-center type-meta">No projects in stage</p>
                  ) : (
                    laneProjects.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => setSelectedProject(p)}
                        className="aki-card p-3.5 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-heading text-sm font-semibold text-[var(--text-primary)]">{p.title}</span>
                          <span className="font-mono-tech text-[11px] text-[var(--accent-cyan)]">{p.metadata.progress ?? 0}%</span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">{p.subtitle}</p>
                        <div className="mt-2.5">
                          <ProgressBar value={p.metadata.progress ?? 0} />
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-1">
                          {(p.metadata.stack ?? []).slice(0, 3).map((tech) => (
                            <Badge key={tech}>{tech}</Badge>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-2">
          {projects.map((p) => {
            const pct = p.metadata.progress ?? 0;
            const linkedTasks = tasks.filter((t) => t.resourceId === p.id);
            const urlDisplay = p.url || (p.localPath ? `local://${p.localPath}` : `https://aki.os/projects/${p.id}`);
            const statusTone = p.status === "completed" || p.status === "active" ? "emerald" : p.status === "in_progress" ? "purple" : "beige";
            const statusText = p.status === "active" ? "Live" : p.status === "completed" ? "Completed" : p.status.replace("_", " ");
            const chips = (p.metadata.stack ?? []).slice(0, 4).map((tech, idx) => ({
              label: tech,
              color: idx % 3 === 0 ? "#61DAFB" : idx % 3 === 1 ? "#A855F7" : "#E6D3B8",
            }));

            return (
              <ShowcaseWindowCard3D
                key={p.id}
                title={p.title}
                description={p.subtitle || "Official software project showcased inside AKI Command OS."}
                urlLabel={urlDisplay}
                liveBadge={p.metadata.devPort ? `:${p.metadata.devPort}` : "Live"}
                statusLabel={statusText}
                statusTone={statusTone}
                accentColor="#A855F7"
                previewEyebrow={p.metadata.stack?.[0] || "AKI Project"}
                previewHeadline={`${p.title}`}
                previewSubtext={p.subtitle || "Engineered for production reliability."}
                icon={<FolderGit2 className="h-5 w-5" />}
                tags={chips.length > 0 ? chips : [{ label: "Software Project", color: "#A855F7" }]}
                onTitleClick={() => setSelectedProject(p)}
                primaryLabel={p.url ? "Live Preview" : p.launchUri ? "Open in IDE" : "Inspect Project"}
                onPrimaryClick={() => {
                  if (p.url) void launchResource(p, "web");
                  else if (p.launchUri) void launchResource(p, "uri");
                  else setSelectedProject(p);
                }}
                secondaryLabel="View Specs"
                onSecondaryClick={() => setSelectedProject(p)}
                backMetrics={[
                  { label: "PROGRESS", value: `${pct}%` },
                  { label: "TASKS", value: `${linkedTasks.length}` },
                  { label: "LAUNCHES", value: `${p.launchCount}` },
                  { label: "STATUS", value: statusText.toUpperCase() },
                ]}
                customMiddleSlot={
                  <div className="space-y-2.5">
                    {p.localPath && (
                      <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/35 px-2.5 py-1.5 font-mono-tech text-[11px] text-[#C9C1D8]">
                        <span className="truncate">{p.localPath}</span>
                        <div className="ml-2 flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(p.localPath);
                              notify("Copied project path");
                            }}
                            aria-label="Copy path"
                            className="text-[#C084FC] hover:text-[#E6D3B8] cursor-pointer"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void launchResource(p, "folder")}
                            aria-label="Open folder"
                            className="text-[#E6D3B8] hover:text-white cursor-pointer"
                          >
                            <FolderOpen className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="mb-1 flex items-center justify-between font-mono-tech text-[10px] text-[#B8AFC8]">
                        <span>Completion Progress</span>
                        <span className="text-[#E6D3B8] font-bold">{pct}%</span>
                      </div>
                      <ProgressBar value={pct} label={`${p.title} progress`} />
                    </div>
                  </div>
                }
              />
            );
          })}
        </div>
      )}

      {/* Detailed Read-Only Project Inspector Modal */}
      <Modal
        open={Boolean(selectedProject)}
        onClose={() => setSelectedProject(null)}
        title={selectedProject?.title ?? "Project Specifications"}
        description={selectedProject?.subtitle}
      >
        {selectedProject && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">{selectedProject.status.replace("_", " ")}</Badge>
              {selectedProject.metadata.devPort && <Badge tone="cyan">Port :{selectedProject.metadata.devPort}</Badge>}
              <Badge>{selectedProject.launchCount} launches</Badge>
            </div>
            {selectedProject.notes && <p className="type-body">{selectedProject.notes}</p>}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 space-y-2.5">
              <div className="type-meta uppercase">Milestones</div>
              {milestones.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">All core architecture milestones verified.</p>
              ) : (
                milestones.map((m) => (
                  <div key={m.id} className="flex w-full items-center gap-2 text-left text-xs">
                    {m.completed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    )}
                    <span className={m.completed ? "line-through text-[var(--text-muted)]" : "text-[var(--text-primary)]"}>{m.title}</span>
                  </div>
                ))
              )}
            </div>
            {selectedProject.url && (
              <div className="flex justify-end">
                <Button size="sm" onClick={() => void launchResource(selectedProject, "web")}>
                  Open Live Project
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
