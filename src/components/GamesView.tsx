"use client";

import React, { useState } from "react";
import { ArrowUpRight, Gamepad2, ShieldCheck } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";
import { Badge, Button, PageHeader, Tabs } from "./ui/primitives";
import { Interactive3DCard } from "./ui/Interactive3DCard";

export function GamesView() {
  const { resources, launchResource } = useWorkspace();
  const [filter, setFilter] = useState<"all" | "browser_game" | "pc_game">("all");

  const allGames = resources.filter((r) => r.domain === "browser_game" || r.domain === "pc_game");
  const games = allGames.filter((g) => filter === "all" || g.domain === filter);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Recreation"
        title="Games Library"
        description="Your browser arenas and desktop titles inside AKI."
        actions={
          <Badge tone="accent">
            <ShieldCheck className="h-3 w-3" /> {allGames.length} Titles
          </Badge>
        }
      />

      <Tabs
        value={filter}
        onChange={setFilter}
        items={[
          { id: "all", label: "All Titles", count: allGames.length },
          { id: "browser_game", label: "Browser", count: allGames.filter((g) => g.domain === "browser_game").length },
          { id: "pc_game", label: "PC / Steam", count: allGames.filter((g) => g.domain === "pc_game").length },
        ]}
      />

      {allGames.length === 0 ? (
        <div className="aki-glass-panel flex flex-col items-center justify-center rounded-[24px] border border-dashed border-[var(--border-subtle)] px-6 py-16 text-center">
          <Gamepad2 className="h-8 w-8 text-[var(--accent-primary)]/70" />
          <p className="mt-3 font-heading text-base font-extrabold text-[var(--text-primary)]">
            No games in your library
          </p>
          <p className="mt-1 max-w-sm text-xs text-[var(--text-secondary)]">
            Your games section is currently empty. Add browser or PC titles whenever you want them to appear here.
          </p>
        </div>
      ) : games.length === 0 ? (
        <div className="aki-surface p-10 text-center">
          <p className="font-heading text-base font-extrabold text-[var(--text-primary)]">No titles in this filter</p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">Switch back to All Titles to view your games.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {games.map((g) => (
            <Interactive3DCard key={g.id} accentColor="#A855F7" tiltStrength={8} className="flex flex-col justify-between p-5">
              <div>
                {g.metadata.imageUrl && (
                  <div className="mb-3.5 h-36 w-full overflow-hidden rounded-2xl border border-white/10 bg-[var(--bg-secondary)]">
                    <img
                      src={g.metadata.imageUrl}
                      alt={g.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
                <div className="mb-3 flex items-center justify-between">
                  <Badge tone={g.domain === "pc_game" ? "violet" : "cyan"}>
                    {g.domain === "pc_game" ? g.metadata.platform || "PC" : "Browser"}
                  </Badge>
                  <span className="type-meta">
                    {g.metadata.publishedBy ? `By ${g.metadata.publishedBy}` : `${g.metadata.playtimeHours ?? 0}h logged`}
                  </span>
                </div>

                <h3 className="type-card text-base">{g.title}</h3>
                <p className="mt-1 type-support">{g.subtitle}</p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {g.metadata.genre && <Badge tone="accent">{g.metadata.genre}</Badge>}
                  {g.tags.slice(0, 3).map((t) => (
                    <Badge key={t}>#{t}</Badge>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  CURATED TITLE
                </span>
                <Button
                  size="sm"
                  className="aki-liquid-btn"
                  rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
                  onClick={() => void launchResource(g, g.launchUri ? "uri" : "web")}
                >
                  Play
                </Button>
              </div>
            </Interactive3DCard>
          ))}
        </div>
      )}
    </div>
  );
}
