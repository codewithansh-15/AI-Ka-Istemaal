"use client";

import React from "react";
import {
  ArrowUpRight,
  Copy,
  FolderOpen,
  Pin,
  Star,
  Terminal,
} from "lucide-react";
import { DOMAIN_CATALOG, ResourceItem } from "@/lib/types";
import { Badge, Button } from "./ui/primitives";
import { Interactive3DCard } from "./ui/Interactive3DCard";
import { TradingCard3D } from "./ui/TradingCard3D";

interface ResourceCardProps {
  item: ResourceItem;
  viewMode?: "grid" | "list";
  onLaunch: (item: ResourceItem, mode?: "web" | "uri" | "folder") => void;
  onTogglePin: (item: ResourceItem) => void;
  onToggleFavorite?: (item: ResourceItem) => void;
  onEdit?: (item: ResourceItem) => void;
  onDelete?: (item: ResourceItem) => void;
  onNotify: (msg: string) => void;
}

function getDomainHostname(url: string): string | null {
  try {
    if (!url.startsWith("http")) return null;
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function ResourceCard({
  item,
  viewMode = "grid",
  onLaunch,
  onTogglePin,
  onToggleFavorite,
  onNotify,
}: ResourceCardProps) {
  const domainInfo = DOMAIN_CATALOG.find((d) => d.id === item.domain);
  const hostname = getDomainHostname(item.url);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    onNotify(`Copied ${label}`);
  };

  if (viewMode === "list") {
    return (
      <article className="aki-card flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-3.5">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] font-heading text-xs font-bold text-[var(--text-primary)]"
            style={{ borderColor: `${item.accentColor || "#A855F7"}40` }}
          >
            {item.title.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate type-card">{item.title}</h3>
              <Badge tone="neutral">{domainInfo?.shortLabel ?? item.domain}</Badge>
              {hostname && <span className="hidden type-meta sm:inline">{hostname}</span>}
            </div>
            {item.subtitle && <p className="truncate text-xs text-[var(--text-secondary)]">{item.subtitle}</p>}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
          <span className="mr-2 type-meta">{item.launchCount}x</span>
          {onToggleFavorite && (
            <button
              type="button"
              onClick={() => onToggleFavorite(item)}
              aria-label="Toggle favorite"
              className={`rounded-lg p-1.5 transition cursor-pointer ${
                item.isFavorite ? "text-amber-300" : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Star className="h-3.5 w-3.5" fill={item.isFavorite ? "currentColor" : "none"} />
            </button>
          )}
          <button
            type="button"
            onClick={() => onTogglePin(item)}
            aria-label="Toggle pin"
            className={`rounded-lg p-1.5 transition cursor-pointer ${
              item.isPinned ? "text-[var(--accent-primary)]" : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Pin className="h-3.5 w-3.5" />
          </button>
          {(item.url || item.launchUri) && (
            <Button
              variant="secondary"
              size="sm"
              rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
              onClick={() => onLaunch(item, item.url ? "web" : "uri")}
            >
              Open
            </Button>
          )}
        </div>
      </article>
    );
  }

  const progressPct =
    item.metadata.progress ??
    (item.metadata.lessonsTotal
      ? Math.min(100, Math.round(((item.metadata.lessonsCompleted ?? 0) / item.metadata.lessonsTotal) * 100))
      : undefined);

  const filledSegments =
    progressPct !== undefined
      ? Math.max(1, Math.min(5, Math.round(progressPct / 20)))
      : Math.max(1, Math.min(5, Math.ceil((item.launchCount + 2) / 10)));

  return (
    <TradingCard3D
      title={item.title}
      subtitle={item.subtitle || item.notes || "Saved workspace asset"}
      pillTag={(domainInfo?.shortLabel ?? item.domain).slice(0, 8)}
      badgeText={`${item.launchCount}x`}
      monogram={item.title.slice(0, 2).toUpperCase()}
      heroStat={progressPct !== undefined ? `${progressPct}%` : String(item.launchCount)}
      heroStatLabel={progressPct !== undefined ? "COMPLETION SCORE" : "TOTAL LAUNCHES"}
      segmentsFilled={filledSegments}
      highlights={
        item.tags.length > 0
          ? item.tags.slice(0, 3).map((t) => `#${t}`)
          : [domainInfo?.shortLabel ?? item.domain, item.status.toUpperCase()]
      }
      metaLeft={hostname ?? (domainInfo?.shortLabel ?? item.domain)}
      metaRight={item.isPinned ? "PINNED" : item.status.toUpperCase()}
      statTiles={[
        { label: "DOMAIN", value: domainInfo?.shortLabel ?? item.domain },
        { label: "STATUS", value: item.status.replace("_", " ").toUpperCase() },
        { label: "FAVORITE", value: item.isFavorite ? "STARRED" : "STANDARD" },
        { label: "SOURCE", value: hostname ?? (item.localPath ? "LOCAL" : "WORKSPACE") },
      ]}
      ctaLabel={item.url || item.launchUri ? "OPEN ASSET" : "VERIFIED"}
      onLaunch={() => {
        if (item.url || item.launchUri) {
          onLaunch(item, item.url ? "web" : "uri");
        }
      }}
      backActions={
        <div className="flex w-full items-center justify-between gap-1">
          <div className="flex items-center gap-0.5">
            {onToggleFavorite && (
              <button
                type="button"
                onClick={() => onToggleFavorite(item)}
                title={item.isFavorite ? "Remove favorite" : "Favorite"}
                aria-label="Toggle favorite"
                className={`rounded-lg p-1.5 transition cursor-pointer ${
                  item.isFavorite ? "text-[#E6D3B8]" : "text-[#CCBEA8]/70 hover:text-[#FAF5EE]"
                }`}
              >
                <Star className="h-3.5 w-3.5" fill={item.isFavorite ? "currentColor" : "none"} />
              </button>
            )}
            <button
              type="button"
              onClick={() => onTogglePin(item)}
              title={item.isPinned ? "Unpin" : "Pin"}
              aria-label="Toggle pin"
              className={`rounded-lg p-1.5 transition cursor-pointer ${
                item.isPinned ? "text-[#C084FC]" : "text-[#CCBEA8]/70 hover:text-[#FAF5EE]"
              }`}
            >
              <Pin className="h-3.5 w-3.5" />
            </button>
            {item.localPath && (
              <button
                type="button"
                onClick={() => onLaunch(item, "folder")}
                title="Open local folder"
                aria-label="Open local folder"
                className="rounded-lg p-1.5 text-[#CCBEA8]/70 hover:text-[#FAF5EE] cursor-pointer"
              >
                <FolderOpen className="h-3.5 w-3.5" />
              </button>
            )}
            {item.launchUri && (
              <button
                type="button"
                onClick={() => onLaunch(item, "uri")}
                title="Launch protocol URI"
                aria-label="Launch protocol URI"
                className="rounded-lg p-1.5 text-[#CCBEA8]/70 hover:text-[#FAF5EE] cursor-pointer"
              >
                <Terminal className="h-3.5 w-3.5" />
              </button>
            )}
            {item.metadata.snippet && (
              <button
                type="button"
                onClick={() => handleCopy(item.metadata.snippet!, "snippet")}
                title="Copy snippet"
                aria-label="Copy snippet"
                className="rounded-lg p-1.5 text-[#CCBEA8]/70 hover:text-[#E6D3B8] cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <span className="font-mono-tech text-[9px] uppercase tracking-widest text-[#E6D3B8]/70">
            CURATED
          </span>
        </div>
      }
    />
  );
}
