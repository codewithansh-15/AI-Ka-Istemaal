"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { LayoutGrid, List, Search, ShieldCheck, Sparkles, Star } from "lucide-react";
import { DOMAIN_CATALOG, ResourceDomain } from "@/lib/types";
import { useWorkspace } from "./WorkspaceContext";
import { ResourceCard } from "./ResourceCard";
import { TradingCard3D } from "./ui/TradingCard3D";
import { Badge, Button, Input, PageHeader, Tabs } from "./ui/primitives";

interface ResourceCollectionViewProps {
  eyebrow: string;
  title: string;
  description: string;
  domains: ResourceDomain[];
  defaultAddDomain?: ResourceDomain;
  addLabel?: string;
}

const CURATED_COLLECTION_CARDS: Record<
  string,
  Array<{ title: string; subtitle: string; pill: string; badge: string; stat: string; tags: string[]; href: string }>
> = {
  "My Apps": [
    {
      title: "Spatial Cloud Dock",
      subtitle: "Instant launch matrix for daily cloud applications & AI tools",
      pill: "APP",
      badge: "0.4ms",
      stat: "100%",
      tags: ["#cloud", "#dock", "VERIFIED"],
      href: "/workspace/ai",
    },
    {
      title: "Native URI Bridge",
      subtitle: "Seamless protocol handoff into desktop IDEs and dev terminals",
      pill: "DEV",
      badge: "URI",
      stat: "98%",
      tags: ["#protocol", "#native", "READY"],
      href: "/workspace/projects",
    },
    {
      title: "Focus Sprint Suite",
      subtitle: "Deep-work timers synchronized with live execution analytics",
      pill: "FLOW",
      badge: "SYNC",
      stat: "96%",
      tags: ["#focus", "#telemetry", "LIVE"],
      href: "/workspace/analytics",
    },
  ],
  Websites: [
    {
      title: "Curated Portal Engine",
      subtitle: "High-signal visual domain directory replacing cluttered browser tabs",
      pill: "WEB",
      badge: "CLEAN",
      stat: "100%",
      tags: ["#portals", "#curated", "HTTPS"],
      href: "/workspace",
    },
    {
      title: "Origin Safety Shield",
      subtitle: "Strict SSRF & protocol verification guarding every external link",
      pill: "SAFE",
      badge: "TLS",
      stat: "100%",
      tags: ["#ssrf-guard", "#security", "LOCKED"],
      href: "/workspace/security",
    },
    {
      title: "AI Research Router",
      subtitle: "Query saved documentation & reference hubs inside AI Studio",
      pill: "DOCS",
      badge: "LOCAL",
      stat: "97%",
      tags: ["#knowledge", "#search", "FAST"],
      href: "/workspace/ai",
    },
  ],
  "Bookmarks & Resources": [
    {
      title: "Indexed Knowledge Vault",
      subtitle: "Structured SQLite WAL tag index for architecture refs & UI kits",
      pill: "VAULT",
      badge: "WAL",
      stat: "100%",
      tags: ["#bookmarks", "#indexed", "CORE"],
      href: "/workspace",
    },
    {
      title: "One-Tap Snippet Deck",
      subtitle: "Copy verified terminal commands and reusable engineering tokens",
      pill: "SNIP",
      badge: "COPY",
      stat: "98%",
      tags: ["#snippets", "#clipboard", "READY"],
      href: "/workspace/ai",
    },
    {
      title: "Brand & Design Assets",
      subtitle: "Official vector monograms, SVG exports, and theme specifications",
      pill: "BRAND",
      badge: "8 SVG",
      stat: "100%",
      tags: ["#design", "#vectors", "OFFICIAL"],
      href: "/workspace/settings",
    },
  ],
};

export function ResourceCollectionView({
  eyebrow,
  title,
  description,
  domains,
}: ResourceCollectionViewProps) {
  const { resources, launchResource, togglePinResource, updateResourceItem, notify } = useWorkspace();

  const [selectedDomain, setSelectedDomain] = useState<string>("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [query, setQuery] = useState("");

  const scoped = useMemo(() => resources.filter((r) => domains.includes(r.domain)), [resources, domains]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scoped.filter((r) => {
      if (selectedDomain !== "all" && r.domain !== selectedDomain) return false;
      if (favoritesOnly && !r.isFavorite) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.subtitle.toLowerCase().includes(q) ||
        r.tags.some((t) => t.toLowerCase().includes(q)) ||
        r.url.toLowerCase().includes(q)
      );
    });
  }, [scoped, selectedDomain, favoritesOnly, query]);

  const tabItems = useMemo(() => {
    const base = [{ id: "all", label: "All", count: scoped.length }];
    if (domains.length <= 1) return base;
    return [
      ...base,
      ...domains.map((dom) => ({
        id: dom,
        label: DOMAIN_CATALOG.find((d) => d.id === dom)?.shortLabel ?? dom,
        count: scoped.filter((r) => r.domain === dom).length,
      })),
    ];
  }, [domains, scoped]);

  const showcaseCards = CURATED_COLLECTION_CARDS[title] ?? CURATED_COLLECTION_CARDS.Websites;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={
          <Badge tone="accent">
            <ShieldCheck className="h-3 w-3" /> Official Curated Showcase
          </Badge>
        }
      />

      {/* Filter & View Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {tabItems.length > 1 && <Tabs items={tabItems} value={selectedDomain} onChange={setSelectedDomain} />}
          <Button
            variant={favoritesOnly ? "secondary" : "outline"}
            size="sm"
            leftIcon={<Star className={`h-3.5 w-3.5 ${favoritesOnly ? "text-amber-300" : ""}`} />}
            onClick={() => setFavoritesOnly((f) => !f)}
          >
            Featured
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${title.toLowerCase()}...`}
              className="pl-8 text-xs"
            />
          </div>
          <div className="flex rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              className={`rounded-lg p-1.5 cursor-pointer transition-colors ${viewMode === "grid" ? "bg-[var(--accent-primary)]/18 text-[var(--accent-primary)]" : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"}`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="List view"
              className={`rounded-lg p-1.5 cursor-pointer transition-colors ${viewMode === "list" ? "bg-[var(--accent-primary)]/18 text-[var(--accent-primary)]" : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"}`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {scoped.length === 0 ? (
        <div className="space-y-4">
          <div className="aki-glass-panel flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
            <div className="inline-flex items-center gap-2 font-mono-tech text-xs text-[var(--accent-cyan)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              CURATED SYSTEM CAPABILITIES • PRIVATE OWNER BACKEND
            </div>
            <Link href="/workspace/ai" className="text-xs font-semibold text-[var(--accent-primary)] hover:underline">
              Explore AI Studio →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {showcaseCards.map((c, idx) => (
              <TradingCard3D
                key={c.title}
                title={c.title}
                subtitle={c.subtitle}
                pillTag={c.pill}
                badgeText={c.badge}
                monogram={c.title.slice(0, 2).toUpperCase()}
                heroStat={c.stat}
                heroStatLabel="SYSTEM READINESS"
                segmentsFilled={5}
                highlights={c.tags}
                metaLeft={title}
                metaRight="CORE MODULE"
                statTiles={[
                  { label: "HUB", value: title },
                  { label: "STATE", value: "ACTIVE" },
                  { label: "ACCESS", value: "CURATED" },
                  { label: "EDITION", value: idx === 0 ? "FLAGSHIP" : "CORE" },
                ]}
                ctaLabel="EXPLORE"
                href={c.href}
              />
            ))}
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="aki-surface p-10 text-center">
          <p className="font-heading text-base font-extrabold text-[var(--text-primary)]">No matching items</p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">Clear your search filter to view the full curated collection.</p>
        </div>
      ) : viewMode === "list" ? (
        <div className="space-y-2.5">
          {filtered.map((item) => (
            <ResourceCard
              key={item.id}
              item={item}
              viewMode="list"
              onLaunch={launchResource}
              onTogglePin={togglePinResource}
              onToggleFavorite={(r) => void updateResourceItem(r.id, { isFavorite: !r.isFavorite })}
              onNotify={notify}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => (
            <ResourceCard
              key={item.id}
              item={item}
              viewMode="grid"
              onLaunch={launchResource}
              onTogglePin={togglePinResource}
              onToggleFavorite={(r) => void updateResourceItem(r.id, { isFavorite: !r.isFavorite })}
              onNotify={notify}
            />
          ))}
        </div>
      )}
    </div>
  );
}
