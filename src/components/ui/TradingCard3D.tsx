"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";

export interface TradingStatTile {
  label: string;
  value: string;
}

export interface TradingCard3DProps {
  title: string;
  subtitle: string;
  pillTag: string;
  badgeText: string;
  monogram: string;
  heroStat: string;
  heroStatLabel: string;
  segmentsFilled?: number; // 1..5
  highlights: string[];
  metaLeft: string;
  metaRight: string;
  statTiles: [TradingStatTile, TradingStatTile, TradingStatTile, TradingStatTile];
  ctaLabel?: string;
  href?: string;
  externalUrl?: string;
  onLaunch?: () => void;
  backActions?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

/**
 * Collectible 3D Flip Trading Card styled after AKI's Logo Purple & Champagne Beige system:
 * - Metallic purple-to-beige beveled bezel + diagonal foil light sweep
 * - Front Face: top-left hexagonal crest, top-right beige coin counter, centered foil emblem stage,
 *   uppercase condensed title + pill tag, dot-separated highlights, telemetry strip, and cream-beige CTA pill
 * - Edge-docked flip toggle revealing Back Face: hero metric, 5-segment progress pill bar,
 *   frosted glass stat grid, and quick action controls
 */
export function TradingCard3D({
  title,
  subtitle,
  pillTag,
  badgeText,
  monogram,
  heroStat,
  heroStatLabel,
  segmentsFilled = 4,
  highlights,
  metaLeft,
  metaRight,
  statTiles,
  ctaLabel = "LAUNCH",
  href,
  externalUrl,
  onLaunch,
  backActions,
  icon,
  className = "",
}: TradingCard3DProps) {
  const [flipped, setFlipped] = useState(false);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const foilRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number>(0);
  const enabledRef = useRef(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    enabledRef.current = !reduced && !coarse;
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enabledRef.current || e.pointerType === "touch") return;
    const el = shellRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    const rx = ((0.5 - py) * 14).toFixed(2);
    const ry = ((px - 0.5) * 14).toFixed(2);
    const xPct = (px * 100).toFixed(1);
    const yPct = (py * 100).toFixed(1);

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      if (!shellRef.current) return;
      shellRef.current.dataset.active = "true";
      shellRef.current.style.setProperty("--rx", `${rx}deg`);
      shellRef.current.style.setProperty("--ry", `${ry}deg`);
      shellRef.current.style.setProperty("--ty", "-6px");
      shellRef.current.style.setProperty("--sc", "1.02");
      if (foilRef.current) {
        foilRef.current.style.background = `radial-gradient(260px circle at ${xPct}% ${yPct}%, rgba(250,245,238,0.22), rgba(168,85,247,0.18) 42%, transparent 72%)`;
      }
    });
  };

  const handlePointerLeave = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const el = shellRef.current;
    if (!el) return;
    el.dataset.active = "false";
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--ty", "0px");
    el.style.setProperty("--sc", "1");
  };

  const renderCta = (label: string) => {
    const cls =
      "aki-liquid-btn flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#FAF5EE] via-[#F2E5D3] to-[#E6D3B8] px-4 font-heading text-xs font-extrabold uppercase tracking-[0.14em] text-[#140B29] shadow-[0_8px_24px_-8px_rgba(230,211,184,0.6)] transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer";
    if (onLaunch) {
      return (
        <button type="button" onClick={onLaunch} className={cls}>
          <span>{label}</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      );
    }
    if (externalUrl && externalUrl.startsWith("http")) {
      return (
        <a href={externalUrl} target="_blank" rel="noreferrer" className={cls}>
          <span>{label}</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      );
    }
    return (
      <Link href={href || "/workspace"} className={cls}>
        <span>{label}</span>
        <ArrowUpRight className="h-3.5 w-3.5" />
      </Link>
    );
  };

  const clampedSegments = Math.max(1, Math.min(5, segmentsFilled));

  return (
    <div
      ref={shellRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      data-active="false"
      className={`aki-interactive-3d aki-flip-scene group relative min-h-[346px] w-full select-none will-change-transform ${className}`}
    >
      <div className="aki-flip-inner h-[346px] w-full" data-flipped={flipped ? "true" : "false"}>
        {/* ==================== FRONT CARD FACE ==================== */}
        <div
          aria-hidden={flipped}
          style={{
            background:
              "linear-gradient(145deg, rgba(230,211,184,0.82) 0%, rgba(168,85,247,0.75) 45%, rgba(124,58,237,0.92) 100%)",
            pointerEvents: flipped ? "none" : "auto",
            opacity: flipped ? 0 : 1,
            transition: "opacity 220ms ease",
          }}
          className="aki-flip-face relative flex h-full flex-col overflow-hidden rounded-[20px] p-[1.5px] shadow-[0_24px_48px_-20px_rgba(8,4,20,0.85)]"
        >
          <div
            className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-[18.5px] p-4"
            style={{
              background:
                "radial-gradient(circle at 50% 24%, rgba(168,85,247,0.34), rgba(32,17,64,0.96) 52%, rgba(12,7,24,0.99) 100%)",
            }}
          >
            {/* Dynamic Foil Light & Diagonal Sheen */}
            <div ref={foilRef} aria-hidden="true" className="aki-card-overlay pointer-events-none absolute inset-0" />
            <div aria-hidden="true" className="aki-foil-sheen pointer-events-none absolute inset-0 opacity-45" />

            {/* Subtle Starlight Foil Micro-Flecks */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  "radial-gradient(#FAF5EE 1px, transparent 1px), radial-gradient(#C084FC 1px, transparent 1px)",
                backgroundSize: "46px 46px, 68px 68px",
                backgroundPosition: "12px 10px, 28px 34px",
              }}
            />

            {/* Top Overlay Header: Left Hex Crest + Right Beige Coin Counter */}
            <div className="relative z-10 flex items-center justify-between">
              {/* Hexagonal Rarity Crest */}
              <div className="relative flex h-9 w-9 items-center justify-center">
                <svg viewBox="0 0 40 40" className="absolute inset-0 h-full w-full drop-shadow-md">
                  <polygon
                    points="20,2 36,11 36,29 20,38 4,29 4,11"
                    fill="url(#akiCrestFill)"
                    stroke="#E6D3B8"
                    strokeWidth="1.4"
                  />
                  <defs>
                    <linearGradient id="akiCrestFill" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#9333EA" />
                      <stop offset="100%" stopColor="#4C1D95" />
                    </linearGradient>
                  </defs>
                </svg>
                <span className="relative z-10 text-[#FAF5EE]">
                  {icon || <Sparkles className="h-3.5 w-3.5 text-[#E6D3B8]" />}
                </span>
              </div>

              {/* Beige Coin + Tabular Numeral Pill */}
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E6D3B8]/35 bg-[#0C0718]/65 px-2.5 py-1 backdrop-blur-md">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-gradient-to-br from-[#FAF5EE] to-[#B08D63] text-[8px] font-black text-[#140B29] shadow-sm">
                  ✦
                </span>
                <span className="font-mono-tech text-xs font-bold tabular-nums text-[#FAF5EE]">{badgeText}</span>
              </div>
            </div>

            {/* Center Collectible Foil Stage */}
            <div className="relative z-10 my-2 flex flex-1 flex-col items-center justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute h-28 w-28 rounded-full blur-2xl"
                style={{
                  background: "radial-gradient(circle, rgba(230,211,184,0.38), rgba(168,85,247,0.32) 55%, transparent)",
                }}
              />
              <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-[#E6D3B8]/40 bg-gradient-to-br from-[#2B1754]/90 via-[#190D34]/95 to-[#100720]/95 shadow-[0_14px_30px_-10px_rgba(168,85,247,0.55),inset_0_1px_0_rgba(250,245,238,0.3)] transition-transform duration-300 group-hover:scale-105">
                <span className="bg-gradient-to-br from-[#FAF5EE] via-[#E6D3B8] to-[#C084FC] bg-clip-text font-heading text-2xl font-black tracking-tighter text-transparent">
                  {monogram}
                </span>
              </div>
            </div>

            {/* Middle-Right Edge Flip Handle */}
            <button
              type="button"
              onClick={() => setFlipped(true)}
              aria-label={`Flip ${title} card to view telemetry stats`}
              title="Flip for Stats"
              className="absolute right-0 top-[46%] z-20 flex h-10 w-6 -translate-y-1/2 items-center justify-center rounded-l-full border border-r-0 border-[#E6D3B8]/45 bg-[#1B1034]/85 text-[#FAF5EE] backdrop-blur-md transition-all hover:w-7 hover:bg-[#7C3AED] cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>

            {/* Lower Collectible Title, Tag Pill, Dot Roster & Telemetry Strip */}
            <div className="relative z-10 space-y-2.5">
              <div className="flex items-center gap-2">
                <h3 className="truncate font-heading text-base font-black uppercase tracking-tight text-[#FAF5EE]">
                  {title}
                </h3>
                <span className="shrink-0 rounded-md border border-[#E6D3B8]/40 bg-[#FAF5EE]/10 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold uppercase tracking-wider text-[#E6D3B8]">
                  {pillTag}
                </span>
              </div>

              <p className="line-clamp-1 text-[11px] text-[#CCBEA8]">{subtitle}</p>

              {/* Horizontal 3-token dot strip */}
              <div className="flex items-center gap-1.5 truncate font-mono-tech text-[10px] text-[#E6D3B8]/90">
                {highlights.slice(0, 3).map((h, i) => (
                  <React.Fragment key={`${h}-${i}`}>
                    {i > 0 && <span className="text-[#A855F7]">•</span>}
                    <span className="truncate">{h}</span>
                  </React.Fragment>
                ))}
              </div>

              {/* Micro Telemetry Footer */}
              <div className="flex items-center justify-between border-t border-white/10 pt-2 font-mono-tech text-[10px] uppercase tracking-wider text-[#CCBEA8]">
                <span className="truncate">{metaLeft}</span>
                <span className="shrink-0 text-[#E6D3B8]">{metaRight}</span>
              </div>

              {renderCta(ctaLabel)}
            </div>
          </div>
        </div>

        {/* ==================== BACK CARD FACE (STATS & TELEMETRY) ==================== */}
        <div
          aria-hidden={!flipped}
          className="aki-flip-face aki-flip-back absolute inset-0 flex h-full flex-col overflow-hidden rounded-[20px] p-[1.5px] shadow-[0_24px_48px_-20px_rgba(8,4,20,0.85)]"
          style={{
            background:
              "linear-gradient(145deg, rgba(168,85,247,0.85) 0%, rgba(230,211,184,0.75) 55%, rgba(124,58,237,0.92) 100%)",
            pointerEvents: flipped ? "auto" : "none",
            opacity: flipped ? 1 : 0,
            transition: "opacity 220ms ease",
          }}
        >
          <div
            className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-[18.5px] p-4"
            style={{
              background:
                "linear-gradient(170deg, rgba(24,14,48,0.98) 0%, rgba(12,7,24,0.99) 100%)",
            }}
          >
            {/* Edge Flip-Back Button */}
            <button
              type="button"
              onClick={() => setFlipped(false)}
              aria-label={`Flip ${title} card back to front`}
              title="Flip Back"
              className="absolute right-0 top-[46%] z-20 flex h-10 w-6 -translate-y-1/2 items-center justify-center rounded-l-full border border-r-0 border-[#E6D3B8]/45 bg-[#1B1034]/85 text-[#FAF5EE] backdrop-blur-md transition-all hover:w-7 hover:bg-[#7C3AED] cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            {/* Top Hero Stat + Segmented 5-Bar Meter */}
            <div className="relative z-10 pr-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-heading text-3xl font-black tracking-tight tabular-nums text-[#FAF5EE]">
                  {heroStat}
                </span>
                <span className="rounded-md border border-[#A855F7]/40 bg-[#9333EA]/20 px-1.5 py-0.5 font-mono-tech text-[9px] font-bold uppercase text-[#C084FC]">
                  {pillTag}
                </span>
              </div>
              <div className="mt-0.5 font-mono-tech text-[9px] font-semibold uppercase tracking-[0.18em] text-[#CCBEA8]">
                {heroStatLabel}
              </div>

              {/* 5-Segment Beige Progress Pill Bar */}
              <div className="mt-2.5 grid grid-cols-5 gap-1.5">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 rounded-full transition-colors ${
                      idx < clampedSegments
                        ? "bg-gradient-to-r from-[#E6D3B8] to-[#FAF5EE] shadow-[0_0_8px_rgba(230,211,184,0.45)]"
                        : "bg-white/10"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Frosted Glass Telemetry Grid (4 Stat Tiles) */}
            <div className="relative z-10 my-2.5 grid grid-cols-2 gap-2 pr-3">
              {statTiles.map((tile) => (
                <div
                  key={tile.label}
                  className="rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-2 backdrop-blur-sm"
                >
                  <div className="truncate font-mono-tech text-[8.5px] uppercase tracking-wider text-[#938470]">
                    {tile.label}
                  </div>
                  <div className="mt-0.5 truncate font-heading text-xs font-extrabold uppercase text-[#FAF5EE]">
                    {tile.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Optional Workspace Action Toolbar (Favorite / Pin / Edit / Delete / URI) */}
            {backActions && (
              <div className="relative z-10 mb-2 flex items-center justify-between rounded-xl border border-[#E6D3B8]/20 bg-[#FAF5EE]/[0.06] px-2.5 py-1.5 pr-4">
                {backActions}
              </div>
            )}

            {/* Bottom CTA */}
            <div className="relative z-10">{renderCta(ctaLabel)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
