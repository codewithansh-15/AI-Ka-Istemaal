"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  CheckCircle2,
  Compass,
  Cpu,
  ExternalLink,
  Eye,
  Gamepad2,
  Globe,
  GraduationCap,
  LayoutGrid,
  Lock,
  RotateCw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Terminal,
  Zap,
} from "lucide-react";

export type ShowcaseVariant =
  | "webapps"
  | "websites"
  | "games"
  | "social"
  | "skills"
  | "courses"
  | "project";

export interface ShowcaseChip {
  label: string;
  color?: string;
}

export interface ShowcaseMetric {
  label: string;
  value: string;
}

export interface ShowcaseWindowCard3DProps {
  variant?: ShowcaseVariant;
  title: string;
  description: string;
  urlLabel: string;
  liveBadge?: string;
  statusLabel?: string;
  statusTone?: "emerald" | "purple" | "beige";
  accentColor?: string;
  previewEyebrow?: string;
  previewHeadline?: string;
  previewSubtext?: string;
  icon: React.ReactNode;
  tags: ShowcaseChip[];
  primaryLabel: string;
  primaryHref?: string;
  primaryExternalUrl?: string;
  onPrimaryClick?: () => void;
  secondaryLabel?: string;
  secondaryHref?: string;
  onSecondaryClick?: () => void;
  backMetrics?: ShowcaseMetric[];
  onTitleClick?: () => void;
  topRightActions?: React.ReactNode;
  customMiddleSlot?: React.ReactNode;
  className?: string;
}

const VARIANT_THEMES: Record<
  ShowcaseVariant,
  {
    border: string;
    cardBg: string;
    stageBg: string;
    ctaBg: string;
    ctaShadow: string;
    backEyebrow: string;
  }
> = {
  webapps: {
    border:
      "linear-gradient(135deg, rgba(168,85,247,0.92) 0%, rgba(192,132,252,0.72) 48%, rgba(230,211,184,0.68) 100%)",
    cardBg:
      "linear-gradient(165deg, rgba(24,13,48,0.98) 0%, rgba(12,7,26,0.99) 62%, rgba(8,4,18,1) 100%)",
    stageBg:
      "linear-gradient(145deg, rgba(35,18,68,0.88) 0%, rgba(13,8,28,0.96) 100%)",
    ctaBg: "from-[#7C3AED] via-[#9333EA] to-[#6366F1]",
    ctaShadow: "0 8px 26px -6px rgba(147,51,234,0.78)",
    backEyebrow: "AKI Launchpad",
  },
  websites: {
    border:
      "linear-gradient(135deg, rgba(230,211,184,0.9) 0%, rgba(176,141,99,0.72) 46%, rgba(124,58,237,0.85) 100%)",
    cardBg:
      "linear-gradient(165deg, rgba(26,20,34,0.98) 0%, rgba(15,11,22,0.99) 62%, rgba(9,7,14,1) 100%)",
    stageBg:
      "linear-gradient(145deg, rgba(44,33,42,0.75) 0%, rgba(16,12,24,0.95) 100%)",
    ctaBg: "from-[#B08D63] via-[#9A744B] to-[#7C3AED]",
    ctaShadow: "0 8px 26px -6px rgba(176,141,99,0.62)",
    backEyebrow: "AKI Web Vault",
  },
  games: {
    border:
      "linear-gradient(135deg, rgba(56,189,248,0.88) 0%, rgba(124,58,237,0.92) 50%, rgba(192,132,252,0.9) 100%)",
    cardBg:
      "linear-gradient(165deg, rgba(14,16,42,0.99) 0%, rgba(9,10,28,0.99) 60%, rgba(5,6,18,1) 100%)",
    stageBg:
      "linear-gradient(160deg, rgba(18,22,56,0.95) 0%, rgba(8,10,26,0.98) 100%)",
    ctaBg: "from-[#0EA5E9] via-[#7C3AED] to-[#A855F7]",
    ctaShadow: "0 8px 28px -6px rgba(56,189,248,0.65)",
    backEyebrow: "AKI Arcade HUD",
  },
  social: {
    border:
      "linear-gradient(135deg, rgba(232,121,249,0.88) 0%, rgba(168,85,247,0.75) 48%, rgba(230,211,184,0.75) 100%)",
    cardBg:
      "linear-gradient(165deg, rgba(32,13,44,0.98) 0%, rgba(16,8,26,0.99) 62%, rgba(9,5,16,1) 100%)",
    stageBg:
      "linear-gradient(145deg, rgba(48,18,62,0.85) 0%, rgba(16,8,26,0.96) 100%)",
    ctaBg: "from-[#C026D3] via-[#9333EA] to-[#7C3AED]",
    ctaShadow: "0 8px 26px -6px rgba(192,38,211,0.65)",
    backEyebrow: "AKI Social Graph",
  },
  skills: {
    border:
      "linear-gradient(135deg, rgba(250,204,21,0.72) 0%, rgba(230,211,184,0.9) 45%, rgba(147,51,234,0.85) 100%)",
    cardBg:
      "linear-gradient(165deg, rgba(28,20,30,0.98) 0%, rgba(15,11,20,0.99) 62%, rgba(9,6,14,1) 100%)",
    stageBg:
      "linear-gradient(145deg, rgba(44,32,26,0.82) 0%, rgba(16,11,22,0.96) 100%)",
    ctaBg: "from-[#D97706] via-[#B08D63] to-[#7C3AED]",
    ctaShadow: "0 8px 26px -6px rgba(217,119,6,0.55)",
    backEyebrow: "AKI Skill Matrix",
  },
  courses: {
    border:
      "linear-gradient(135deg, rgba(16,185,129,0.72) 0%, rgba(168,85,247,0.8) 52%, rgba(250,245,238,0.82) 100%)",
    cardBg:
      "linear-gradient(165deg, rgba(17,22,40,0.98) 0%, rgba(10,12,26,0.99) 62%, rgba(6,8,18,1) 100%)",
    stageBg:
      "linear-gradient(145deg, rgba(20,32,48,0.88) 0%, rgba(10,12,24,0.97) 100%)",
    ctaBg: "from-[#10B981] via-[#7C3AED] to-[#6366F1]",
    ctaShadow: "0 8px 26px -6px rgba(16,185,129,0.58)",
    backEyebrow: "AKI Study Track",
  },
  project: {
    border:
      "linear-gradient(135deg, rgba(192,132,252,0.85) 0%, rgba(124,58,237,0.55) 45%, rgba(230,211,184,0.72) 100%)",
    cardBg:
      "linear-gradient(165deg, rgba(20,12,38,0.98) 0%, rgba(11,7,23,0.99) 62%, rgba(8,5,16,1) 100%)",
    stageBg:
      "linear-gradient(145deg, rgba(18,9,38,0.95) 0%, rgba(11,6,23,0.98) 100%)",
    ctaBg: "from-[#7C3AED] via-[#8B5CF6] to-[#6366F1]",
    ctaShadow: "0 8px 26px -6px rgba(124,58,237,0.75)",
    backEyebrow: "AKI Project Core",
  },
};

const STATUS_STYLES: Record<"emerald" | "purple" | "beige", { dot: string; pill: string }> = {
  emerald: {
    dot: "bg-emerald-400 shadow-[0_0_8px_#34d399]",
    pill: "border-emerald-400/30 bg-emerald-500/15 text-emerald-300",
  },
  purple: {
    dot: "bg-[#C084FC] shadow-[0_0_8px_#c084fc]",
    pill: "border-[#A855F7]/35 bg-[#A855F7]/15 text-[#E9D5FF]",
  },
  beige: {
    dot: "bg-[#E6D3B8] shadow-[0_0_8px_#e6d3b8]",
    pill: "border-[#E6D3B8]/35 bg-[#E6D3B8]/15 text-[#FAF5EE]",
  },
};

/**
 * Futuristic 3D Browser-Window Showcase Card inspired by Obsidian Purple + Champagne Beige glass aesthetics:
 * - Features a macOS-style frosted address chrome bar, live emerald badge, cosmic miniature viewport preview,
 *   floating 3D emblem squircle, glowing orbital halo ring, and cursor-driven 3D turning/tilt + 180deg flip.
 */
export function ShowcaseWindowCard3D({
  variant = "project",
  title,
  description,
  urlLabel,
  liveBadge = "Live",
  statusLabel = "Active",
  statusTone = "emerald",
  accentColor = "#A855F7",
  previewEyebrow = "AKI Command",
  previewHeadline = "Build. Connect. Launch.",
  previewSubtext = "Unified modular control inside one spatial workspace.",
  icon,
  tags,
  primaryLabel,
  primaryHref,
  primaryExternalUrl,
  onPrimaryClick,
  secondaryLabel,
  secondaryHref,
  onSecondaryClick,
  backMetrics,
  onTitleClick,
  topRightActions,
  customMiddleSlot,
  className = "",
}: ShowcaseWindowCard3DProps) {
  const uid = useId().replace(/:/g, "");
  const theme = VARIANT_THEMES[variant];
  const [flipped, setFlipped] = useState(false);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number>(0);
  const enabledRef = useRef(true);
  const flippedRef = useRef(false);

  // Continuous physics state for butter-smooth exponential damping (no sudden pop on hover)
  const physicsRef = useRef({
    curRx: 0,
    curRy: 0,
    curRz: 0,
    curTy: 0,
    curTz: 0,
    curSc: 1,
    tgtRx: 0,
    tgtRy: 0,
    tgtRz: 0,
    tgtTy: 0,
    tgtTz: 0,
    tgtSc: 1,
    px: 0.5,
    py: 0.5,
    active: false,
    lastTs: 0,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    enabledRef.current = !reduced && !coarse;
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const stepPhysics = (ts: number) => {
    const el = shellRef.current;
    if (!el) {
      rafRef.current = 0;
      return;
    }
    const p = physicsRef.current;
    const dt = p.lastTs ? Math.min(0.05, (ts - p.lastTs) / 1000) : 1 / 60;
    p.lastTs = ts;

    // Frame-rate independent smooth damping (~6.2 on enter/move, ~5.0 on release)
    const speed = p.active ? 6.5 : 5.2;
    const alpha = 1 - Math.exp(-speed * dt);

    p.curRx += (p.tgtRx - p.curRx) * alpha;
    p.curRy += (p.tgtRy - p.curRy) * alpha;
    p.curRz += (p.tgtRz - p.curRz) * alpha;
    p.curTy += (p.tgtTy - p.curTy) * alpha;
    p.curTz += (p.tgtTz - p.curTz) * alpha;
    p.curSc += (p.tgtSc - p.curSc) * alpha;

    el.style.setProperty("--rx", `${p.curRx.toFixed(2)}deg`);
    el.style.setProperty("--ry", `${p.curRy.toFixed(2)}deg`);
    el.style.setProperty("--rz", `${p.curRz.toFixed(2)}deg`);
    el.style.setProperty("--ty", `${p.curTy.toFixed(2)}px`);
    el.style.setProperty("--tz", `${p.curTz.toFixed(2)}px`);
    el.style.setProperty("--sc", `${p.curSc.toFixed(4)}`);

    if (sheenRef.current && p.active) {
      const xPct = (p.px * 100).toFixed(1);
      const yPct = (p.py * 100).toFixed(1);
      sheenRef.current.style.background = `radial-gradient(280px circle at ${xPct}% ${yPct}%, rgba(250,245,238,0.22), ${accentColor}30 45%, transparent 74%)`;
    }

    const remaining =
      Math.abs(p.tgtRx - p.curRx) +
      Math.abs(p.tgtRy - p.curRy) +
      Math.abs(p.tgtRz - p.curRz) +
      Math.abs(p.tgtTy - p.curTy) +
      Math.abs(p.tgtTz - p.curTz) +
      Math.abs(p.tgtSc - p.curSc) * 100;

    if (p.active || remaining > 0.04) {
      rafRef.current = requestAnimationFrame(stepPhysics);
    } else {
      // Snap cleanly to final settled target and pause RAF until next interaction
      el.style.setProperty("--rx", `${p.tgtRx}deg`);
      el.style.setProperty("--ry", `${p.tgtRy}deg`);
      el.style.setProperty("--rz", `${p.tgtRz}deg`);
      el.style.setProperty("--ty", `${p.tgtTy}px`);
      el.style.setProperty("--tz", `${p.tgtTz}px`);
      el.style.setProperty("--sc", `${p.tgtSc}`);
      p.lastTs = 0;
      rafRef.current = 0;
    }
  };

  const ensureLoop = () => {
    if (!rafRef.current) {
      physicsRef.current.lastTs = 0;
      rafRef.current = requestAnimationFrame(stepPhysics);
    }
  };

  const applyTilt = (px: number, py: number, active: boolean) => {
    const el = shellRef.current;
    if (!el) return;
    el.dataset.active = active ? "true" : "false";
    const p = physicsRef.current;
    p.active = active;
    p.px = px;
    p.py = py;

    if (!active) {
      p.tgtRx = 0;
      p.tgtRy = flippedRef.current ? 180 : 0;
      p.tgtRz = 0;
      p.tgtTy = 0;
      p.tgtTz = 0;
      p.tgtSc = 1;
      ensureLoop();
      return;
    }

    // Continuous smooth 3D turning angles with zero center jump
    const dx = px - 0.5;
    const dy = 0.5 - py;
    const ryBase = dx * 28;
    p.tgtRy = flippedRef.current ? 180 - ryBase * 0.45 : ryBase;
    p.tgtRx = dy * 18;
    p.tgtRz = dx * -2.2;
    p.tgtTy = -8;
    p.tgtTz = 18;
    p.tgtSc = 1.018;
    ensureLoop();
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enabledRef.current || e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    applyTilt(px, py, true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enabledRef.current || e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    applyTilt(px, py, true);
  };

  const handlePointerLeave = () => {
    applyTilt(0.5, 0.5, false);
  };

  const toggleFlip = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = !flippedRef.current;
    flippedRef.current = next;
    setFlipped(next);
    const p = physicsRef.current;
    p.tgtRy = next ? 180 : 0;
    p.tgtRx = 0;
    p.tgtRz = 0;
    if (!enabledRef.current && shellRef.current) {
      shellRef.current.style.setProperty("--ry", next ? "180deg" : "0deg");
      return;
    }
    ensureLoop();
  };

  const st = STATUS_STYLES[statusTone];

  const primaryBtnCls = `aki-liquid-btn inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r ${theme.ctaBg} px-3.5 text-xs font-bold text-[#FAF5EE] transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] cursor-pointer whitespace-nowrap`;

  const secondaryBtnCls =
    "inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 text-xs font-semibold text-[#F4F0FA] transition-all duration-200 hover:border-[#E6D3B8]/45 hover:bg-white/[0.09] hover:scale-[1.02] cursor-pointer whitespace-nowrap";

  const renderSpecializedHeader = () => {
    if (variant === "games") {
      return (
        <div className="relative z-10 flex items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-1.5 rounded-lg border border-sky-400/35 bg-sky-500/10 px-2 py-1 text-[10px] font-mono-tech font-bold text-sky-300">
            <Gamepad2 className="h-3 w-3 text-sky-300" />
            <span>PLAYER 01</span>
          </div>
          <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg border border-violet-400/25 bg-black/45 px-2.5 py-1 text-[10px] font-mono-tech text-[#C4B5FD]">
            <Zap className="h-2.5 w-2.5 text-amber-300" />
            <span className="truncate uppercase tracking-wider">ARCADE HUD</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {topRightActions}
            <span className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 animate-pulse" />
              120 FPS
            </span>
          </div>
        </div>
      );
    }

    if (variant === "websites") {
      return (
        <div className="relative z-10 flex items-center justify-between gap-1.5 pb-3">
          <div className="flex items-center gap-1 shrink-0">
            <span className="inline-flex items-center gap-1 rounded-t-lg border border-b-0 border-[#E6D3B8]/35 bg-[#E6D3B8]/15 px-2 py-1 text-[10px] font-heading font-bold text-[#FAF5EE]">
              <Globe className="h-2.5 w-2.5 text-[#E6D3B8]" />
              Tabs
            </span>
            <span className="rounded-md px-1.5 py-0.5 text-[10px] text-[#9E94B3] bg-white/[0.04]">+</span>
          </div>
          <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full border border-[#E6D3B8]/25 bg-black/40 px-2.5 py-1 text-[10px] font-mono-tech text-[#E6D3B8]">
            <Lock className="h-2.5 w-2.5 shrink-0 text-[#E6D3B8]" />
            <span className="truncate">{urlLabel}</span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#E6D3B8]/35 bg-[#E6D3B8]/15 px-2 py-0.5 text-[10px] font-bold text-[#FAF5EE]">
            <Star className="h-2.5 w-2.5 fill-[#E6D3B8] text-[#E6D3B8]" />
            Pin
          </span>
        </div>
      );
    }

    if (variant === "webapps") {
      return (
        <div className="relative z-10 flex items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-1.5 rounded-xl border border-[#A855F7]/35 bg-[#A855F7]/15 px-2 py-1 text-[10px] font-heading font-bold text-[#E9D5FF]">
            <LayoutGrid className="h-3 w-3 text-[#C084FC]" />
            <span>DOCK</span>
          </div>
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 text-[10px] font-mono-tech text-[#C9C1D8]">
            <Search className="h-2.5 w-2.5 shrink-0 text-[#C084FC]" />
            <span className="truncate">Launch Apps...</span>
          </div>
          <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${st.pill}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
            {liveBadge}
          </span>
        </div>
      );
    }

    if (variant === "social") {
      return (
        <div className="relative z-10 flex items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-1.5 rounded-full border border-fuchsia-400/35 bg-fuchsia-500/15 px-2.5 py-1 text-[10px] font-mono-tech font-bold text-fuchsia-200">
            <span>@aki.creator</span>
          </div>
          <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border border-white/10 bg-black/35 px-2 py-1 text-[10px] font-mono-tech text-[#D4C7E5]">
            <ShieldCheck className="h-3 w-3 text-emerald-400 shrink-0" />
            <span className="truncate">2FA Vault Sync</span>
          </div>
          <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${st.pill}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
            Online
          </span>
        </div>
      );
    }

    if (variant === "skills") {
      return (
        <div className="relative z-10 flex items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/15 px-2 py-1 text-[10px] font-mono-tech font-bold text-amber-200">
            <Cpu className="h-3 w-3 text-amber-300" />
            <span>LVL 08</span>
          </div>
          <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E6D3B8]/25 bg-black/40 px-2.5 py-1 text-[10px] font-mono-tech text-[#E6D3B8]">
            <Compass className="h-2.5 w-2.5 text-[#E6D3B8]" />
            <span className="truncate">SKILL RADAR</span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#E6D3B8]/35 bg-[#E6D3B8]/15 px-2 py-0.5 text-[10px] font-bold text-[#FAF5EE]">
            Mastery
          </span>
        </div>
      );
    }

    if (variant === "courses") {
      return (
        <div className="relative z-10 flex items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2 py-1 text-[10px] font-heading font-bold text-emerald-200">
            <GraduationCap className="h-3 w-3 text-emerald-300" />
            <span>SYLLABUS</span>
          </div>
          <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-2.5 py-1 text-[10px] font-mono-tech text-[#C9C1D8]">
            <Bookmark className="h-2.5 w-2.5 text-[#A855F7]" />
            <span className="truncate">3 Active Tracks</span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
            Study
          </span>
        </div>
      );
    }

    return (
      <div className="relative z-10 flex items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full border border-white/10 bg-black/40 px-2.5 py-1 text-[10px] font-mono-tech text-[#B8AFC8]">
          <Terminal className="h-2.5 w-2.5 shrink-0 text-[#C084FC]" />
          <span className="truncate">{urlLabel}</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {topRightActions}
          <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${st.pill}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
            {liveBadge}
          </span>
        </div>
      </div>
    );
  };

  const renderSpecializedScene = () => {
    if (variant === "games") {
      return (
        <div
          className="relative z-10 overflow-hidden rounded-xl border border-sky-400/25 p-3"
          style={{ background: theme.stageBg, transform: "translateZ(18px)" }}
        >
          {/* Neon Perspective Synth Grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 opacity-35"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(56,189,248,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(168,85,247,0.45) 1px, transparent 1px)",
              backgroundSize: "16px 12px",
              transform: "perspective(180px) rotateX(55deg)",
              transformOrigin: "bottom",
            }}
          />

          <div className="relative flex items-center justify-between gap-2.5">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="inline-flex items-center gap-1 rounded bg-sky-500/20 px-1.5 py-0.5 font-mono-tech text-[8px] font-bold tracking-wider text-sky-300">
                ARCADE • STEAM
              </div>
              <div className="font-heading text-xs font-black leading-tight text-[#FAF5EE]">
                {previewHeadline}
              </div>
              <div className="flex items-center gap-2 pt-0.5 font-mono-tech text-[9px] text-sky-200/90">
                <span>XP 9,420</span>
                <span className="h-1 w-1 rounded-full bg-amber-300" />
                <span className="text-amber-200">Streak 7d</span>
              </div>
            </div>

            {/* Neon Controller Artwork (tilts & glows on hover) */}
            <div className="relative flex h-[78px] w-[88px] shrink-0 items-center justify-center transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6">
              <div
                className="absolute inset-1 rounded-full blur-md opacity-80"
                style={{ background: "radial-gradient(circle, rgba(56,189,248,0.48), rgba(168,85,247,0.35), transparent 76%)" }}
              />
              <svg viewBox="0 0 96 76" className="relative h-full w-full drop-shadow-[0_0_12px_rgba(56,189,248,0.6)]">
                {/* Gamepad Shell */}
                <path
                  d="M25 22 C15 22 9 34 11 52 C12 60 19 63 25 57 L34 46 H62 L71 57 C77 63 84 60 85 52 C87 34 81 22 71 22 Z"
                  fill="#181236"
                  stroke="#38BDF8"
                  strokeWidth="2"
                />
                {/* Left D-Pad */}
                <rect x="24" y="31" width="5" height="13" rx="1.5" fill="#E6D3B8" />
                <rect x="20" y="35" width="13" height="5" rx="1.5" fill="#E6D3B8" />
                {/* Right Arcade Buttons */}
                <circle cx="67" cy="31" r="2.7" fill="#38BDF8" />
                <circle cx="73" cy="36.5" r="2.7" fill="#A855F7" />
                <circle cx="61" cy="36.5" r="2.7" fill="#F472B6" />
                <circle cx="67" cy="42" r="2.7" fill="#34D399" />
                {/* Center Glowing Core */}
                <circle cx="48" cy="35" r="4" fill="#38BDF8" opacity="0.85" />
              </svg>
            </div>
          </div>
        </div>
      );
    }

    if (variant === "webapps") {
      return (
        <div
          className="relative z-10 overflow-hidden rounded-xl border border-[#A855F7]/25 p-3"
          style={{ background: theme.stageBg, transform: "translateZ(18px)" }}
        >
          <div className="flex items-center justify-between">
            <span className="font-mono-tech text-[9px] font-bold uppercase tracking-wider text-[#C084FC]">
              One-Click App Dock
            </span>
            <span className="rounded-full bg-[#A855F7]/25 px-2 py-0.5 text-[8px] font-bold text-[#FAF5EE]">
              Instant Launch
            </span>
          </div>

          {/* Interactive-looking App Squircle Shelf */}
          <div className="mt-2.5 grid grid-cols-4 gap-2">
            {[
              { code: "AI", bg: "from-[#A855F7] to-[#7C3AED]", ring: "border-[#E6D3B8]/40" },
              { code: "DEV", bg: "from-[#6366F1] to-[#4338CA]", ring: "border-white/25" },
              { code: "UI", bg: "from-[#C084FC] to-[#9333EA]", ring: "border-white/25" },
              { code: "OPS", bg: "from-[#B08D63] to-[#7C3AED]", ring: "border-[#E6D3B8]/40" },
            ].map((app, i) => (
              <div
                key={app.code}
                className={`flex h-12 flex-col items-center justify-center rounded-xl border ${app.ring} bg-gradient-to-br ${app.bg} shadow-md transition-transform duration-500 group-hover:-translate-y-1.5`}
                style={{ transitionDelay: `${i * 45}ms` }}
              >
                <span className="font-heading text-[11px] font-black text-[#FAF5EE]">{app.code}</span>
                <span className="h-1 w-3 rounded-full bg-white/45 mt-0.5" />
              </div>
            ))}
          </div>

          {/* Dock Platform Shelf Reflection */}
          <div className="mt-2.5 h-1.5 w-full rounded-full bg-gradient-to-r from-transparent via-[#A855F7]/45 to-transparent" />
        </div>
      );
    }

    if (variant === "websites") {
      return (
        <div
          className="relative z-10 overflow-hidden rounded-xl border border-[#E6D3B8]/25 p-3"
          style={{ background: theme.stageBg, transform: "translateZ(18px)" }}
        >
          <div className="flex items-center justify-between">
            <span className="font-mono-tech text-[9px] font-bold uppercase tracking-wider text-[#E6D3B8]">
              Visual Portal Cards
            </span>
            <span className="text-[9px] text-[#C9C1D8]">Zero Tab Clutter</span>
          </div>

          {/* Fanned Stacked Bookmark Cards (fan out smoothly on hover!) */}
          <div className="relative mt-2.5 flex h-[68px] items-center justify-center">
            <div className="absolute left-2 top-2 w-[44%] rounded-lg border border-white/15 bg-[#1B132C] p-2 shadow-lg transition-transform duration-500 -rotate-6 group-hover:-rotate-12 group-hover:-translate-x-1.5">
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-sky-400" />
                <span className="text-[8px] font-mono-tech text-[#FAF5EE]">docs.dev</span>
              </div>
              <div className="mt-1.5 h-1.5 w-4/5 rounded bg-white/20" />
              <div className="mt-1 h-1.5 w-3/5 rounded bg-white/10" />
            </div>

            <div className="relative z-10 w-[48%] rounded-lg border border-[#E6D3B8]/45 bg-gradient-to-br from-[#2B1D3D] to-[#171024] p-2.5 shadow-xl transition-transform duration-500 group-hover:-translate-y-1.5 group-hover:scale-105">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#E6D3B8]" />
                  <span className="text-[9px] font-heading font-bold text-[#FAF5EE]">Pinned Site</span>
                </div>
                <Star className="h-2.5 w-2.5 fill-[#E6D3B8] text-[#E6D3B8]" />
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded bg-[#E6D3B8]/35" />
              <div className="mt-1 h-1.5 w-2/3 rounded bg-[#A855F7]/40" />
            </div>

            <div className="absolute right-2 top-2 w-[44%] rounded-lg border border-white/15 bg-[#1B132C] p-2 shadow-lg transition-transform duration-500 rotate-6 group-hover:rotate-12 group-hover:translate-x-1.5">
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="text-[8px] font-mono-tech text-[#FAF5EE]">portal.io</span>
              </div>
              <div className="mt-1.5 h-1.5 w-4/5 rounded bg-white/20" />
              <div className="mt-1 h-1.5 w-1/2 rounded bg-white/10" />
            </div>
          </div>
        </div>
      );
    }

    if (variant === "social") {
      return (
        <div
          className="relative z-10 overflow-hidden rounded-xl border border-fuchsia-400/25 p-3"
          style={{ background: theme.stageBg, transform: "translateZ(18px)" }}
        >
          <div className="flex items-center justify-between gap-2">
            {/* Creator Constellation Graph */}
            <div className="relative flex h-[78px] w-[108px] shrink-0 items-center justify-center">
              <svg viewBox="0 0 110 80" className="h-full w-full">
                {/* Network signal lines */}
                <line x1="55" y1="40" x2="20" y2="18" stroke="#C084FC" strokeWidth="1.2" strokeDasharray="3 3" strokeOpacity="0.65" />
                <line x1="55" y1="40" x2="90" y2="18" stroke="#E6D3B8" strokeWidth="1.2" strokeDasharray="3 3" strokeOpacity="0.65" />
                <line x1="55" y1="40" x2="22" y2="63" stroke="#E879F9" strokeWidth="1.2" strokeDasharray="3 3" strokeOpacity="0.65" />
                <line x1="55" y1="40" x2="88" y2="63" stroke="#38BDF8" strokeWidth="1.2" strokeDasharray="3 3" strokeOpacity="0.65" />

                {/* Platform Satellite Badges */}
                <g className="transition-transform duration-500 group-hover:scale-105">
                  <circle cx="20" cy="18" r="10" fill="#1E1038" stroke="#C084FC" strokeWidth="1.2" />
                  <text x="20" y="21" textAnchor="middle" fill="#FAF5EE" fontSize="7" fontWeight="bold">GH</text>

                  <circle cx="90" cy="18" r="10" fill="#1E1038" stroke="#E6D3B8" strokeWidth="1.2" />
                  <text x="90" y="21" textAnchor="middle" fill="#E6D3B8" fontSize="7" fontWeight="bold">X</text>

                  <circle cx="22" cy="63" r="10" fill="#1E1038" stroke="#E879F9" strokeWidth="1.2" />
                  <text x="22" y="66" textAnchor="middle" fill="#F5D0FE" fontSize="7" fontWeight="bold">YT</text>

                  <circle cx="88" cy="63" r="10" fill="#1E1038" stroke="#38BDF8" strokeWidth="1.2" />
                  <text x="88" y="66" textAnchor="middle" fill="#BAE6FD" fontSize="7" fontWeight="bold">IN</text>
                </g>

                {/* Central Creator Pulse Core */}
                <circle cx="55" cy="40" r="16" fill="rgba(232,121,249,0.16)" />
                <circle cx="55" cy="40" r="11" fill="#7C3AED" stroke="#FAF5EE" strokeOpacity="0.55" strokeWidth="1.3" />
                <text x="55" y="43" textAnchor="middle" fill="#FAF5EE" fontSize="8" fontWeight="900">@</text>
              </svg>
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="font-heading text-xs font-black leading-tight text-[#FAF5EE]">
                {previewHeadline}
              </div>
              <div className="rounded-lg border border-white/10 bg-black/35 px-2 py-1 text-[9px] font-mono-tech text-[#E6D3B8] truncate">
                Copy Handle • AES Vault
              </div>
              <div className="flex items-center gap-1 text-[9px] text-emerald-300">
                <ShieldCheck className="h-3 w-3 shrink-0" />
                <span>Encrypted Logins</span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (variant === "skills") {
      return (
        <div
          className="relative z-10 overflow-hidden rounded-xl border border-[#E6D3B8]/30 p-3"
          style={{ background: theme.stageBg, transform: "translateZ(18px)" }}
        >
          <div className="flex items-center justify-between gap-2.5">
            {/* Radar Web Polygon */}
            <div className="relative flex h-[78px] w-[78px] shrink-0 items-center justify-center transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6">
              <svg viewBox="0 0 80 80" className="h-full w-full drop-shadow-[0_0_10px_rgba(230,211,184,0.35)]">
                {/* Concentric Pentagons */}
                <polygon points="40,7 71,29 59,65 21,65 9,29" fill="none" stroke="#E6D3B8" strokeOpacity="0.22" strokeWidth="1" />
                <polygon points="40,17 61,32 53,56 27,56 19,32" fill="none" stroke="#E6D3B8" strokeOpacity="0.25" strokeWidth="1" />
                {/* Active Skill Mastery Shape */}
                <polygon
                  points="40,12 66,30 55,61 24,54 16,31"
                  fill="rgba(168,85,247,0.34)"
                  stroke="#E6D3B8"
                  strokeWidth="1.6"
                />
                {/* Skill Nodes */}
                <circle cx="40" cy="12" r="2.6" fill="#FAF5EE" />
                <circle cx="66" cy="30" r="2.6" fill="#FBBF24" />
                <circle cx="55" cy="61" r="2.6" fill="#A855F7" />
                <circle cx="24" cy="54" r="2.6" fill="#38BDF8" />
                <circle cx="16" cy="31" r="2.6" fill="#34D399" />
              </svg>
            </div>

            {/* Skill Mastery Gauges */}
            <div className="min-w-0 flex-1 space-y-2">
              {[
                { name: "Architecture", pct: "88%", width: "w-[88%]", bar: "from-[#E6D3B8] to-[#A855F7]" },
                { name: "Deep Focus", pct: "76%", width: "w-[76%]", bar: "from-[#FBBF24] to-[#D97706]" },
                { name: "Shipping", pct: "92%", width: "w-[92%]", bar: "from-[#A855F7] to-[#38BDF8]" },
              ].map((sk) => (
                <div key={sk.name}>
                  <div className="flex justify-between text-[9px] font-mono-tech text-[#E6D3B8]">
                    <span>{sk.name}</span>
                    <span>{sk.pct}</span>
                  </div>
                  <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div className={`h-full rounded-full bg-gradient-to-r ${sk.bar} ${sk.width}`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (variant === "courses") {
      return (
        <div
          className="relative z-10 overflow-hidden rounded-xl border border-emerald-400/25 p-3"
          style={{ background: theme.stageBg, transform: "translateZ(18px)" }}
        >
          <div className="flex items-center justify-between gap-2.5">
            {/* Syllabus Chapter Checkboxes */}
            <div className="min-w-0 flex-1 space-y-1.5">
              {[
                { label: "01 Core Foundations", done: true },
                { label: "02 Practical Lab", done: true },
                { label: "03 Capstone Notes", done: false },
              ].map((ch) => (
                <div
                  key={ch.label}
                  className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/35 px-2 py-1 text-[9px] font-mono-tech"
                >
                  <CheckCircle2
                    className={`h-3 w-3 shrink-0 ${ch.done ? "text-emerald-400" : "text-[#9E94B3]"}`}
                  />
                  <span className={`truncate ${ch.done ? "text-[#FAF5EE]" : "text-[#E6D3B8]"}`}>
                    {ch.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Completion Progress Ring */}
            <div className="relative flex h-[74px] w-[74px] shrink-0 items-center justify-center transition-transform duration-500 group-hover:scale-110">
              <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
                <circle cx="40" cy="40" r="28" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="6" />
                <circle
                  cx="40"
                  cy="40"
                  r="28"
                  fill="none"
                  stroke={`url(#${uid}-courseRing)`}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray="176"
                  strokeDashoffset="44"
                />
                <defs>
                  <linearGradient id={`${uid}-courseRing`} x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#34D399" />
                    <stop offset="100%" stopColor="#A855F7" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-heading text-xs font-black text-[#FAF5EE]">75%</span>
                <span className="font-mono-tech text-[7px] uppercase text-emerald-300">Ready</span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Default "project" variant (for user-created software projects in ProjectsView)
    return (
      <div
        className="relative z-10 overflow-hidden rounded-xl border border-white/10 p-3"
        style={{ background: theme.stageBg, transform: "translateZ(18px)" }}
      >
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-md bg-gradient-to-br from-[#A855F7] to-[#E6D3B8]" />
            <span className="font-heading text-[9px] font-bold tracking-wide text-[#FAF5EE]/90">
              {previewEyebrow}
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-[8px] text-[#9E94B3]">
            <span>Repo</span>
            <span>Build</span>
            <span>Deploy</span>
          </div>
          <span className="rounded-full bg-[#7C3AED]/85 px-2 py-0.5 text-[8px] font-bold text-[#FAF5EE]">
            GIT
          </span>
        </div>

        <div className="relative mt-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="font-heading text-xs font-black leading-tight tracking-[-0.02em] text-[#FAF5EE] line-clamp-2">
              {previewHeadline}
            </div>
            <p className="text-[10px] leading-snug text-[#B8AFC8] line-clamp-2">
              {previewSubtext}
            </p>
            <div className="flex items-center gap-1.5 pt-1">
              <span className="rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#A855F7] px-2 py-0.5 text-[8px] font-bold text-[#FAF5EE]">
                Launch →
              </span>
              <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[8px] font-medium text-[#E6D3B8]">
                IDE Open
              </span>
            </div>
          </div>

          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6">
            <div
              className="absolute inset-1 rounded-full blur-md opacity-70"
              style={{
                background: `radial-gradient(circle, ${accentColor}88, rgba(230,211,184,0.28) 60%, transparent 80%)`,
              }}
            />
            <svg viewBox="0 0 80 80" className="relative h-full w-full drop-shadow-[0_0_12px_rgba(168,85,247,0.65)]">
              <ellipse
                cx="40"
                cy="40"
                rx="34"
                ry="12"
                transform="rotate(-24 40 40)"
                fill="none"
                stroke="#E6D3B8"
                strokeOpacity="0.65"
                strokeWidth="1.4"
              />
              <ellipse
                cx="40"
                cy="40"
                rx="28"
                ry="9"
                transform="rotate(18 40 40)"
                fill="none"
                stroke="#C084FC"
                strokeOpacity="0.8"
                strokeWidth="1.2"
              />
              <circle cx="40" cy="40" r="13" fill={`url(#${uid}-miniCore)`} stroke="#FAF5EE" strokeOpacity="0.4" strokeWidth="1" />
              <defs>
                <radialGradient id={`${uid}-miniCore`} cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#FAF5EE" />
                  <stop offset="45%" stopColor="#A855F7" />
                  <stop offset="100%" stopColor="#1E103A" />
                </radialGradient>
              </defs>
            </svg>
          </div>
        </div>
      </div>
    );
  };

  const renderPrimaryButton = () => {
    if (onPrimaryClick) {
      return (
        <button type="button" onClick={onPrimaryClick} className={primaryBtnCls} style={{ boxShadow: theme.ctaShadow }}>
          <Eye className="h-3.5 w-3.5 shrink-0" />
          <span>{primaryLabel}</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
        </button>
      );
    }
    if (primaryExternalUrl && primaryExternalUrl.startsWith("http")) {
      return (
        <a href={primaryExternalUrl} target="_blank" rel="noreferrer" className={primaryBtnCls} style={{ boxShadow: theme.ctaShadow }}>
          <Eye className="h-3.5 w-3.5 shrink-0" />
          <span>{primaryLabel}</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
        </a>
      );
    }
    return (
      <Link href={primaryHref || "/workspace"} className={primaryBtnCls} style={{ boxShadow: theme.ctaShadow }}>
        <Eye className="h-3.5 w-3.5 shrink-0" />
        <span>{primaryLabel}</span>
        <ArrowRight className="h-3.5 w-3.5 shrink-0" />
      </Link>
    );
  };

  const renderSecondaryButton = () => {
    if (onSecondaryClick) {
      return (
        <button type="button" onClick={onSecondaryClick} className={secondaryBtnCls}>
          <span>{secondaryLabel || "Details"}</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
        </button>
      );
    }
    if (secondaryHref) {
      return (
        <Link href={secondaryHref} className={secondaryBtnCls}>
          <span>{secondaryLabel || "Explore"}</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0" />
        </Link>
      );
    }
    return (
      <button type="button" onClick={toggleFlip} className={secondaryBtnCls} aria-label={`Turn ${title} card in 3D`}>
        <RotateCw className="h-3.5 w-3.5 shrink-0 text-[#E6D3B8] transition-transform duration-300 group-hover:rotate-90" />
        <span>{secondaryLabel || "3D Turn"}</span>
      </button>
    );
  };

  return (
    <div className={`aki-showcase-stage group relative h-full ${className}`}>
      <div
        ref={shellRef}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        data-active="false"
        data-flipped={flipped ? "true" : "false"}
        className="aki-showcase-turn relative h-full w-full will-change-transform"
      >
        {/* Outer Glowing 3D Orbital Halo Ring (visible/spinning smoothly on hover) */}
        <div aria-hidden="true" className="aki-orbital-halo" />

        {/* Ambient Purple + Beige Backdrop Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-2 -z-10 rounded-[28px] opacity-30 blur-2xl transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-80"
          style={{
            background: `radial-gradient(circle at 30% 20%, ${accentColor}55, rgba(230,211,184,0.22) 55%, transparent 78%)`,
          }}
        />

        {/* Top-left floating sparkle accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-3 left-4 z-30 flex h-6 w-6 items-center justify-center text-[#C084FC] opacity-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 group-hover:-translate-y-1"
          style={{ transform: "translateZ(42px)" }}
        >
          <Sparkles className="h-4 w-4 drop-shadow-[0_0_10px_rgba(192,132,252,0.9)]" />
        </div>

        {/* Floating 3D Squircle Emblem Badge on Left Bezel (clears card title cleanly) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-3.5 top-[24%] z-30 flex h-10 w-10 items-center justify-center rounded-2xl border border-[#E6D3B8]/40 bg-gradient-to-br from-[#2B174D]/95 via-[#170C30]/95 to-[#0B0617]/95 text-[#FAF5EE] shadow-[0_14px_28px_-6px_rgba(124,58,237,0.75)] backdrop-blur-xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1.5 group-hover:-rotate-6"
          style={{ transform: "translateZ(48px)", color: accentColor === "#B08D63" ? "#E6D3B8" : "#C084FC" }}
        >
          {icon}
        </div>

        {/* ==================== FRONT BROWSER WINDOW FACE ==================== */}
        <div
          aria-hidden={flipped}
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            pointerEvents: flipped ? "none" : "auto",
            background: theme.border,
          }}
          className="relative flex h-full flex-col rounded-[22px] p-[1.5px] shadow-[0_24px_56px_-18px_rgba(8,3,20,0.92)]"
        >
          <div
            className="relative flex h-full flex-col justify-between overflow-hidden rounded-[20.5px] p-3.5 sm:p-4"
            style={{ background: theme.cardBg }}
          >
            {/* Dynamic Cursor Light Glaze */}
            <div ref={sheenRef} aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

            <div>
              {/* 1. Specialized Card Topic Header Bar */}
              {renderSpecializedHeader()}

              {/* 2. Specialized Visual Scene Viewport */}
              {renderSpecializedScene()}

              {/* 3. Title + Status Pill + Description */}
              <div className="relative z-10 mt-3.5" style={{ transform: "translateZ(22px)" }}>
                <div className="flex items-start justify-between gap-2">
                  {onTitleClick ? (
                    <button
                      type="button"
                      onClick={onTitleClick}
                      className="inline-flex items-center gap-1.5 text-left font-heading text-[17px] font-black tracking-[-0.025em] text-[#FAF5EE] hover:text-[#E6D3B8] transition-colors cursor-pointer"
                    >
                      <span className="truncate">{title}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#9E94B3]" />
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 font-heading text-[17px] font-black tracking-[-0.025em] text-[#FAF5EE]">
                      <span className="truncate">{title}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#9E94B3]" />
                    </div>
                  )}

                  <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${st.pill}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                    {statusLabel}
                  </span>
                </div>

                <p className="mt-1.5 text-xs leading-relaxed text-[#B8AFC8] line-clamp-2">{description}</p>
              </div>

              {/* Optional Middle Slot (used cleanly in ProjectsView for path & progress slider) */}
              {customMiddleSlot && <div className="relative z-10 mt-3">{customMiddleSlot}</div>}

              {/* 4. Tech / Capability Chips */}
              {tags.length > 0 && (
                <div className="relative z-10 mt-3 flex flex-wrap gap-1.5">
                  {tags.slice(0, 4).map((tag, idx) => {
                    const chipDot = tag.color || (idx % 2 === 0 ? "#A855F7" : "#E6D3B8");
                    return (
                      <span
                        key={tag.label}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-semibold text-[#EDE7F6]"
                      >
                        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: chipDot }} />
                        {tag.label}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 5. Dual Bottom CTA Pill Actions */}
            <div className="relative z-10 mt-4 flex items-center gap-2.5 pt-1" style={{ transform: "translateZ(26px)" }}>
              {renderPrimaryButton()}
              {renderSecondaryButton()}
            </div>
          </div>
        </div>

        {/* ==================== BACK FACE (180deg 3D TURN) ==================== */}
        <div
          aria-hidden={!flipped}
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
            pointerEvents: flipped ? "auto" : "none",
            background: theme.border,
          }}
          className="absolute inset-0 flex flex-col rounded-[22px] p-[1.5px] shadow-[0_24px_56px_-18px_rgba(8,3,20,0.95)]"
        >
          <div
            className="flex h-full flex-col justify-between overflow-hidden rounded-[20.5px] p-4 sm:p-5"
            style={{ background: theme.cardBg }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E6D3B8]/30 bg-white/5 text-[#E6D3B8]">
                    {icon}
                  </span>
                  <div>
                    <div className="font-mono-tech text-[9px] uppercase tracking-widest text-[#E6D3B8]">
                      {theme.backEyebrow}
                    </div>
                    <div className="font-heading text-sm font-extrabold text-[#FAF5EE]">{title}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleFlip}
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-[#FAF5EE] hover:border-[#E6D3B8]/50 cursor-pointer"
                >
                  <RotateCw className="h-3 w-3" /> Front
                </button>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[#C9C1D8]">{description}</p>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {(backMetrics && backMetrics.length > 0
                  ? backMetrics
                  : [
                      { label: "MODULE STATUS", value: statusLabel.toUpperCase() },
                      { label: "SYNC LAYER", value: "SQLite WAL" },
                      { label: "ENDPOINT", value: urlLabel.replace(/^https?:\/\//, "") },
                      { label: "SECURITY", value: "AES-256" },
                    ]
                ).map((m) => (
                  <div key={m.label} className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                    <div className="font-mono-tech text-[9px] uppercase tracking-wider text-[#9E94B3]">{m.label}</div>
                    <div className="mt-0.5 truncate font-heading text-xs font-bold text-[#FAF5EE]">{m.value}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2.5">
              {renderPrimaryButton()}
              <button type="button" onClick={toggleFlip} className={secondaryBtnCls}>
                <RotateCw className="h-3.5 w-3.5 text-[#E6D3B8]" />
                <span>Back to Front</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
