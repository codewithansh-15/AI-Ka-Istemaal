"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Camera, Cpu, Layers, Pause, Play, ShieldCheck, Sparkles } from "lucide-react";
import { MOTION_EASE } from "@/lib/motion";

export interface AtlasVisualItem {
  id: string;
  title: string;
  eyebrow: string;
  caption: string;
  src: string;
  fallbackSrc: string;
  sourceBadge: "AI Render" | "Unsplash Photo";
  metricLabel: string;
  metricValue: string;
  href: string;
  accent: string;
}

const ATLAS_VISUALS: AtlasVisualItem[] = [
  {
    id: "spatial-core",
    title: "Spatial Prism Engine",
    eyebrow: "CUSTOM 3D RENDER // AKI CORE",
    caption:
      "Multi-layered obsidian refraction orb ringed by champagne titanium trajectories—representing AKI's zero-latency local command graph.",
    src: "/visuals/aki-spatial-core.jpg",
    fallbackSrc: "/visuals/aki-spatial-core.jpg",
    sourceBadge: "AI Render",
    metricLabel: "Render Fidelity",
    metricValue: "60 FPS WebGL",
    href: "/workspace",
    accent: "#A855F7",
  },
  {
    id: "studio-horizon",
    title: "Command Workstation",
    eyebrow: "CUSTOM 3D RENDER // FOCUS DESK",
    caption:
      "Every browser tab, creative app, code repo, and course unified on one calm surface with zero visual noise.",
    src: "/visuals/aki-studio-horizon.jpg",
    fallbackSrc: "/visuals/aki-spatial-core.jpg",
    sourceBadge: "AI Render",
    metricLabel: "Workspace Hubs",
    metricValue: "14 Modules",
    href: "/workspace/apps",
    accent: "#E6D3B8",
  },
  {
    id: "circuit-matrix",
    title: "Neural Intent Circuitry",
    eyebrow: "CURATED PHOTOGRAPHY // ARCHITECTURE",
    caption:
      "Deterministic pattern matching runs locally on Node + SQLite—routing natural commands without leaking third-party API keys.",
    src: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1400&q=85",
    fallbackSrc: "/visuals/aki-spatial-core.jpg",
    sourceBadge: "Unsplash Photo",
    metricLabel: "External API Keys",
    metricValue: "0 Required",
    href: "/workspace/ai",
    accent: "#63D9E8",
  },
  {
    id: "vault-monolith",
    title: "Cryptographic Vault Core",
    eyebrow: "CUSTOM 3D RENDER // ZERO-TRUST",
    caption:
      "Encrypted credential envelopes powered by AES-256-GCM authenticated encryption, scrypt keys, and HttpOnly session isolation.",
    src: "/visuals/aki-vault-monolith.jpg",
    fallbackSrc: "/visuals/aki-vault-monolith.jpg",
    sourceBadge: "AI Render",
    metricLabel: "Cipher Standard",
    metricValue: "AES-256-GCM",
    href: "/workspace/security",
    accent: "#C084FC",
  },
  {
    id: "esports-arena",
    title: "Arcade & Rig Sync",
    eyebrow: "CURATED PHOTOGRAPHY // GAMING HUB",
    caption:
      "Pair installed desktop Steam/PC builds and instant browser arenas side-by-side with session logs and quick launch.",
    src: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1400&q=85",
    fallbackSrc: "/visuals/aki-studio-horizon.jpg",
    sourceBadge: "Unsplash Photo",
    metricLabel: "Launch Mode",
    metricValue: "One-Click",
    href: "/workspace/games",
    accent: "#A855F7",
  },
  {
    id: "fiber-backbone",
    title: "SQLite WAL Fabric",
    eyebrow: "CURATED PHOTOGRAPHY // STORAGE",
    caption:
      "Sub-millisecond transactional persistence with write-ahead logging, automatic circuit-breaker telemetry, and JSON snapshots.",
    src: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1400&q=85",
    fallbackSrc: "/visuals/aki-vault-monolith.jpg",
    sourceBadge: "Unsplash Photo",
    metricLabel: "DB Engine",
    metricValue: "WAL Mode",
    href: "/workspace/analytics",
    accent: "#E6D3B8",
  },
];

const MINI_GALLERY_CARDS = [
  {
    id: "fluid-motion",
    title: "Liquid Glass Motion",
    subtitle: "Fluid specular waves & pointer physics",
    src: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=85",
    fallbackSrc: "/visuals/aki-spatial-core.jpg",
    tag: "GSAP + Motion",
    href: "/workspace/websites",
    badge: "Internet Visual",
  },
  {
    id: "math-knowledge",
    title: "Deep Skill Telemetry",
    subtitle: "Structured learning syllabi & study roadmaps",
    src: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=1200&q=85",
    fallbackSrc: "/visuals/aki-studio-horizon.jpg",
    tag: "Courses & Notes",
    href: "/workspace/courses",
    badge: "Internet Visual",
  },
  {
    id: "desk-aura",
    title: "Ambient Creator Studio",
    subtitle: "Zero clutter across projects, bookmarks & apps",
    src: "/visuals/aki-studio-horizon.jpg",
    fallbackSrc: "/visuals/aki-studio-horizon.jpg",
    tag: "Spatial Workspace",
    href: "/workspace/projects",
    badge: "AKI Render",
  },
  {
    id: "topo-waves",
    title: "3D Depth Surfaces",
    subtitle: "Tactile elevation & cursor-reactive shaders",
    src: "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1200&q=85",
    fallbackSrc: "/visuals/aki-spatial-core.jpg",
    tag: "Three.js WebGL",
    href: "/workspace",
    badge: "Internet Visual",
  },
];

function ResilientVisualImage({
  src,
  fallbackSrc,
  alt,
  className = "",
  priority = false,
}: {
  src: string;
  fallbackSrc: string;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  const [currentSrc, setCurrentSrc] = useState(src);

  useEffect(() => {
    setCurrentSrc(src);
  }, [src]);

  return (
    <img
      src={currentSrc}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      referrerPolicy="no-referrer"
      onError={() => {
        if (currentSrc !== fallbackSrc) setCurrentSrc(fallbackSrc);
      }}
      className={className}
    />
  );
}

export function VisualAtlasSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [hoveredStage, setHoveredStage] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const activeItem = ATLAS_VISUALS[activeIndex];

  useEffect(() => {
    if (!autoPlay || hoveredStage) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % ATLAS_VISUALS.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [autoPlay, hoveredStage]);

  return (
    <section
      id="visual-atlas"
      className="relative overflow-hidden border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/35 py-20 sm:py-24"
    >
      {/* Subtle Ambient Violet/Beige Atmospheric Halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-0 h-[28rem] w-[28rem] rounded-full opacity-25 blur-3xl"
        style={{ background: "radial-gradient(circle, rgba(168,85,247,0.42), rgba(230,211,184,0.12), transparent 72%)" }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)]">
              <Camera className="h-3.5 w-3.5" /> Visual Atlas &amp; Motion Gallery
            </span>
            <h2 className="mt-2 font-heading text-3xl font-black tracking-[-0.04em] sm:text-5xl">
              Crafted atmosphere meets spatial depth.
            </h2>
            <p className="mt-2.5 type-body">
              Custom-generated Obsidian &amp; Champagne 3D renders blended with curated architectural photography—animated
              with slow Ken Burns drift, holographic sweeps, and cursor parallax.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-end">
            <button
              type="button"
              onClick={() => setAutoPlay((v) => !v)}
              className="aki-liquid-btn inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono-tech text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/50 hover:text-[var(--text-primary)] cursor-pointer"
            >
              {autoPlay ? <Pause className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> : <Play className="h-3.5 w-3.5 text-emerald-400" />}
              {autoPlay ? "Auto Cycle" : "Paused"}
            </button>
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-3 py-2 font-mono-tech text-[11px] text-[var(--text-muted)]">
              0{activeIndex + 1} / 0{ATLAS_VISUALS.length}
            </span>
          </div>
        </div>

        {/* Interactive Cinematic Spotlight Frame */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div
            ref={stageRef}
            onMouseEnter={() => setHoveredStage(true)}
            onMouseLeave={() => {
              setHoveredStage(false);
              if (stageRef.current) {
                stageRef.current.style.setProperty("--vx", "0px");
                stageRef.current.style.setProperty("--vy", "0px");
              }
            }}
            onPointerMove={(e) => {
              const el = stageRef.current;
              if (!el || e.pointerType === "touch") return;
              const rect = el.getBoundingClientRect();
              const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
              const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
              el.style.setProperty("--vx", `${(-nx * 14).toFixed(1)}px`);
              el.style.setProperty("--vy", `${(-ny * 10).toFixed(1)}px`);
            }}
            className="aki-glass-panel group relative aspect-[16/10] w-full overflow-hidden rounded-[26px] lg:col-span-8"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeItem.id}
                initial={{ opacity: 0, scale: 1.06 }}
                animate={{ opacity: 1, scale: 1.0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.65, ease: MOTION_EASE }}
                className="absolute inset-0"
              >
                <div
                  className="h-full w-full transition-transform duration-300 ease-out will-change-transform"
                  style={{
                    transform: "translate3d(var(--vx, 0px), var(--vy, 0px), 0) scale(1.06)",
                  }}
                >
                  <motion.div
                    animate={{ scale: [1, 1.045, 1] }}
                    transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
                    className="h-full w-full"
                  >
                    <ResilientVisualImage
                      src={activeItem.src}
                      fallbackSrc={activeItem.fallbackSrc}
                      alt={activeItem.title}
                      priority
                      className="h-full w-full object-cover brightness-[0.86] contrast-[1.08]"
                    />
                  </motion.div>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Color Harmony Tint + Cinematic Readability Vignette */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(9,6,18,0.22) 0%, rgba(9,6,18,0.18) 45%, rgba(9,6,18,0.9) 100%)",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-30 mix-blend-color"
              style={{
                background: "radial-gradient(circle at 25% 25%, rgba(168,85,247,0.45), rgba(230,211,184,0.2), transparent 72%)",
              }}
            />

            {/* Holographic Animated Sweep Line */}
            <motion.div
              aria-hidden="true"
              animate={{ x: ["-120%", "220%"] }}
              transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut", repeatDelay: 2 }}
              className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-[#E6D3B8]/12 to-transparent"
            />

            {/* Top Floating Telemetry Pills */}
            <div className="relative z-10 flex items-center justify-between gap-2 p-4 sm:p-6">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6D3B8]/25 bg-[#090612]/70 px-3 py-1 font-mono-tech text-[10px] font-semibold uppercase tracking-widest text-[#E6D3B8] backdrop-blur-md">
                <Sparkles className="h-3 w-3 text-[#C084FC]" />
                {activeItem.sourceBadge}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#A855F7]/30 bg-[#090612]/75 px-3 py-1 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#FAF5EE] backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {activeItem.metricLabel}: <span className="text-[#E6D3B8]">{activeItem.metricValue}</span>
              </span>
            </div>

            {/* Bottom Caption Overlay */}
            <div className="absolute inset-x-0 bottom-0 z-10 p-5 sm:p-7">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${activeItem.id}-meta`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.32, ease: MOTION_EASE }}
                  className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
                >
                  <div className="max-w-lg">
                    <div className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C084FC]">
                      {activeItem.eyebrow}
                    </div>
                    <h3 className="mt-1 font-heading text-2xl font-black tracking-[-0.03em] text-[#FAF5EE] sm:text-3xl">
                      {activeItem.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#E6D3B8]/85 sm:text-sm">{activeItem.caption}</p>
                  </div>

                  <Link
                    href={activeItem.href}
                    className="aki-liquid-btn inline-flex shrink-0 items-center gap-2 rounded-full border border-[#E6D3B8]/35 bg-gradient-to-r from-[#7C3AED] to-[#A855F7] px-4 py-2 font-heading text-xs font-bold text-[#FAF5EE] shadow-lg shadow-[#7C3AED]/35 hover:scale-[1.03] transition-transform"
                  >
                    Explore Module <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </motion.div>
              </AnimatePresence>

              {/* Progress Track Bars */}
              <div className="mt-4 grid grid-cols-6 gap-1.5">
                {ATLAS_VISUALS.map((vis, i) => (
                  <button
                    key={vis.id}
                    type="button"
                    aria-label={`Select visual ${vis.title}`}
                    onClick={() => setActiveIndex(i)}
                    className="group/bar h-1.5 overflow-hidden rounded-full bg-white/15 cursor-pointer"
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        i === activeIndex
                          ? "w-full bg-gradient-to-r from-[#A855F7] to-[#E6D3B8]"
                          : i < activeIndex
                            ? "w-full bg-[#A855F7]/50"
                            : "w-0 group-hover/bar:w-1/2 group-hover/bar:bg-white/40"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Selector Stack */}
          <div className="flex flex-col gap-2.5 lg:col-span-4">
            {ATLAS_VISUALS.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`group relative flex items-center gap-3.5 rounded-2xl border p-3 text-left transition-all duration-200 cursor-pointer ${
                    selected
                      ? "border-[#A855F7]/55 bg-[var(--bg-elevated)] shadow-[0_12px_30px_-14px_rgba(168,85,247,0.55)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 hover:border-[var(--accent-primary)]/35 hover:bg-[var(--bg-surface)]"
                  }`}
                >
                  <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-white/10">
                    <ResilientVisualImage
                      src={item.src}
                      fallbackSrc={item.fallbackSrc}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-heading text-sm font-extrabold text-[var(--text-primary)]">
                        {item.title}
                      </span>
                      <span className="shrink-0 font-mono-tech text-[9px] uppercase tracking-wider text-[var(--text-muted)]">
                        0{idx + 1}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                      {item.sourceBadge} • {item.metricValue}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Lower Kinetic Mosaic Strip */}
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {MINI_GALLERY_CARDS.map((card, i) => (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: i * 0.06, ease: MOTION_EASE }}
            >
              <Link
                href={card.href}
                className="group relative block aspect-[4/3] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-surface)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#A855F7]/50 hover:shadow-[0_20px_38px_-16px_rgba(168,85,247,0.45)]"
              >
                <ResilientVisualImage
                  src={card.src}
                  fallbackSrc={card.fallbackSrc}
                  alt={card.title}
                  className="h-full w-full object-cover brightness-[0.82] transition-transform duration-700 ease-out group-hover:scale-110"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090612] via-[#090612]/40 to-transparent"
                />
                <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3.5">
                  <span className="rounded-full border border-[#E6D3B8]/25 bg-[#090612]/70 px-2.5 py-0.5 font-mono-tech text-[9px] font-semibold uppercase tracking-wider text-[#E6D3B8] backdrop-blur-md">
                    {card.badge}
                  </span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[#FAF5EE] backdrop-blur-md transition-transform duration-300 group-hover:rotate-45 group-hover:bg-[#A855F7]">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <div className="flex items-center gap-1.5 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#C084FC]">
                    {i === 0 ? <Layers className="h-3 w-3" /> : i === 2 ? <Cpu className="h-3 w-3" /> : <ShieldCheck className="h-3 w-3" />}
                    {card.tag}
                  </div>
                  <div className="mt-0.5 font-heading text-base font-extrabold text-[#FAF5EE]">{card.title}</div>
                  <div className="mt-0.5 text-xs text-[#CCBEA8]">{card.subtitle}</div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
