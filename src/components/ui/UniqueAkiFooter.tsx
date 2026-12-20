"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Activity,
  AppWindow,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  CheckSquare,
  Compass,
  CornerDownLeft,
  FileText,
  FolderGit2,
  Globe,
  LayoutDashboard,
  Lock,
  Newspaper,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import { AkiLogo } from "../AkiLogo";

interface UniqueAkiFooterProps {
  iceTheme: boolean;
}

const TELEPORT_TARGETS: Array<{ cmd: string; label: string; href: string }> = [
  { cmd: "/workspace", label: "Overview", href: "/workspace" },
  { cmd: "/apps", label: "My Apps", href: "/workspace/apps" },
  { cmd: "/ai", label: "AI Studio", href: "/workspace/ai" },
  { cmd: "/projects", label: "Projects", href: "/workspace/projects" },
  { cmd: "/blogs", label: "Daily Blogs", href: "/blogs" },
];

export function UniqueAkiFooter({ iceTheme }: UniqueAkiFooterProps) {
  const router = useRouter();
  const wordmarkRef = useRef<HTMLDivElement | null>(null);
  const spotGradRef = useRef<SVGRadialGradientElement | null>(null);
  const spotLayerRef = useRef<SVGTextElement | null>(null);
  const [cliQuery, setCliQuery] = useState("");
  const [pingResult, setPingResult] = useState<string | null>(null);
  const [pinging, setPinging] = useState(false);

  // Silky 120fps lerped GPU spotlight on the monumental AI KA ISTEMAAL SVG wordmark
  useEffect(() => {
    const container = wordmarkRef.current;
    const grad = spotGradRef.current;
    const layer = spotLayerRef.current;
    if (!container || !grad || !layer) return;

    let targetX = 500;
    let targetY = 78;
    let curX = 500;
    let curY = 78;
    let hovering = false;
    let raf = 0;
    let rect = container.getBoundingClientRect();

    const updateRect = () => {
      rect = container.getBoundingClientRect();
    };

    const tick = () => {
      curX += (targetX - curX) * 0.14;
      curY += (targetY - curY) * 0.14;
      grad.setAttribute("cx", curX.toFixed(1));
      grad.setAttribute("cy", curY.toFixed(1));

      if (Math.abs(targetX - curX) > 0.25 || Math.abs(targetY - curY) > 0.25) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    const startTick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onEnter = () => {
      hovering = true;
      updateRect();
      layer.style.opacity = "1";
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (!hovering) {
        hovering = true;
        updateRect();
        layer.style.opacity = "1";
      }
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
      targetX = nx * 1000;
      targetY = ny * 150;
      startTick();
    };

    const onLeave = () => {
      hovering = false;
      targetX = 500;
      targetY = 78;
      layer.style.opacity = "0.28";
      startTick();
    };

    container.addEventListener("pointerenter", onEnter, { passive: true });
    container.addEventListener("pointermove", onMove, { passive: true });
    container.addEventListener("pointerleave", onLeave, { passive: true });
    window.addEventListener("resize", updateRect, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      container.removeEventListener("pointerenter", onEnter);
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", updateRect);
    };
  }, []);

  const handleTeleport = (raw: string) => {
    const q = raw.trim().toLowerCase();
    if (!q) return;
    const direct = TELEPORT_TARGETS.find(
      (t) => t.cmd === q || t.label.toLowerCase().includes(q.replace(/^\//, ""))
    );
    if (direct) {
      router.push(direct.href);
      return;
    }
    if (q.includes("blog")) return router.push("/blogs");
    if (q.includes("priv")) return router.push("/privacy");
    if (q.includes("term")) return router.push("/terms");
    if (q.includes("proj")) return router.push("/workspace/projects");
    if (q.includes("web")) return router.push("/workspace/websites");
    if (q.includes("task")) return router.push("/workspace/tasks");
    if (q.includes("cal")) return router.push("/workspace/calendar");
    router.push("/workspace");
  };

  const runHealthPing = async () => {
    setPinging(true);
    const t0 = performance.now();
    try {
      const res = await fetch("/api/health");
      const ms = Math.max(1, Math.round(performance.now() - t0));
      if (res.ok) {
        const data = (await res.json()) as { schemaVersion?: string; uptimeSeconds?: number };
        setPingResult(`200 OK • ${ms}ms • Schema ${data.schemaVersion ?? "WAL"}`);
      } else {
        setPingResult(`HTTP ${res.status} (${ms}ms)`);
      }
    } catch {
      setPingResult("Offline / Check Local Server");
    } finally {
      setPinging(false);
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="relative overflow-hidden border-t border-[var(--border-subtle)] bg-[#07050F] pt-16 pb-6 text-[var(--text-primary)]">
      {/* Ambient Radial Vault Horizon Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/2 h-64 w-[52rem] -translate-x-1/2 rounded-full opacity-35 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(168,85,247,0.45) 0%, rgba(230,211,184,0.16) 45%, transparent 72%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-8">
        {/* Unique Interactive Teleport Command Deck Card */}
        <div className="aki-glass-panel mb-14 overflow-hidden rounded-[26px] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 font-mono-tech text-[10px] font-bold uppercase tracking-[0.22em] text-[#E6D3B8]">
                <Sparkles className="h-3.5 w-3.5 text-[#C084FC]" />
                FOOTER TELEPORT DECK // ZERO-LATENCY LAUNCH
              </div>
              <h3 className="mt-2 font-heading text-2xl font-black tracking-[-0.03em] text-[#FAF5EE] sm:text-3xl">
                Jump straight to any corner of your digital world.
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#CCBEA8] sm:text-sm">
                Type a module name or click a quick-teleport pill, run a live kernel health ping, or warp straight back to
                the hero horizon.
              </p>
            </div>

            {/* Orbital Warp-to-Top Magnetic Core */}
            <div className="flex items-center gap-4 self-start lg:self-center">
              <button
                type="button"
                onClick={runHealthPing}
                disabled={pinging}
                className="aki-liquid-btn inline-flex items-center gap-2 rounded-full border border-[#E6D3B8]/25 bg-[#151026]/90 px-4 py-2.5 font-mono-tech text-[11px] font-semibold text-[#E6D3B8] hover:border-[#A855F7]/60 cursor-pointer"
              >
                <Activity className={`h-3.5 w-3.5 text-emerald-400 ${pinging ? "animate-spin" : ""}`} />
                {pingResult ?? "Ping Local Kernel"}
              </button>

              <button
                type="button"
                onClick={scrollToTop}
                title="Warp to Top"
                aria-label="Scroll back to top"
                className="group relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[#E6D3B8]/35 bg-gradient-to-br from-[#7C3AED] to-[#A855F7] text-[#FAF5EE] shadow-[0_0_28px_-4px_rgba(168,85,247,0.75)] transition-transform duration-300 hover:scale-110 cursor-pointer"
              >
                <motion.span
                  aria-hidden="true"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
                  className="pointer-events-none absolute -inset-1.5 rounded-full border border-dashed border-[#E6D3B8]/40"
                />
                <ArrowUp className="h-5 w-5 transition-transform duration-300 group-hover:-translate-y-0.5" />
              </button>
            </div>
          </div>

          {/* Interactive Command Input + Quick Teleport Pills */}
          <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#07050E]/85 p-3 sm:flex-row sm:items-center sm:justify-between">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleTeleport(cliQuery);
              }}
              className="flex flex-1 items-center gap-2.5 px-2"
            >
              <Terminal className="h-4 w-4 shrink-0 text-[#C084FC]" />
              <input
                value={cliQuery}
                onChange={(e) => setCliQuery(e.target.value)}
                placeholder="Type destination (e.g. apps, games, ai, projects, privacy)..."
                aria-label="Footer quick teleport command"
                className="w-full bg-transparent font-mono-tech text-xs text-[#FAF5EE] placeholder-[#938470] outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-full bg-[#7C3AED]/85 px-3 py-1.5 font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#FAF5EE] hover:bg-[#A855F7] transition-colors cursor-pointer"
              >
                Go <CornerDownLeft className="h-3 w-3" />
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2.5 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
              {TELEPORT_TARGETS.map((target) => (
                <Link
                  key={target.cmd}
                  href={target.href}
                  className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono-tech text-[10px] text-[#CCBEA8] hover:border-[#A855F7]/50 hover:bg-[#A855F7]/20 hover:text-[#FAF5EE] transition-colors"
                >
                  {target.cmd}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Cool Interactive Liquid-Glass Footer Links Grid */}
        <div className="grid grid-cols-1 gap-8 border-b border-[var(--border-subtle)] pb-12 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-3">
            <AkiLogo variant="primary" tone="dark" size={40} showTagline={false} />
            <p className="max-w-sm text-sm leading-relaxed text-[#CCBEA8]">
              Your Entire Digital World. One Command Center. Built with fluid liquid-glass motion, zero-key AI routing,
              and private SQLite persistence.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[#120D22] px-3.5 py-1.5 font-mono-tech text-[11px] text-[#E6D3B8]">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              SQLite WAL • Liquid OS v2.2
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 lg:col-span-9">
            {[
              {
                index: "01",
                title: "Core Hubs",
                icon: Compass,
                accent: "#A855F7",
                links: [
                  { label: "Overview Hub", desc: "Command dashboard", href: "/workspace", icon: LayoutDashboard, tone: "#A855F7" },
                  { label: "My Apps", desc: "Curated app deck", href: "/workspace/apps", icon: AppWindow, tone: "#C084FC" },
                  { label: "Websites", desc: "Portal library", href: "/workspace/websites", icon: Globe, tone: "#E6D3B8" },
                  { label: "Projects", desc: "Featured builds", href: "/workspace/projects", icon: FolderGit2, tone: "#38BDF8" },
                ],
              },
              {
                index: "02",
                title: "Journal & AI",
                icon: BookOpen,
                accent: "#E6D3B8",
                links: [
                  { label: "Daily Blogs", desc: "Stories & updates", href: "/blogs", icon: Newspaper, tone: "#E6D3B8" },
                  { label: "AI Studio", desc: "Single-window agent", href: "/workspace/ai", icon: BrainCircuit, tone: "#A855F7" },
                  { label: "Tasks & Goals", desc: "Execution planner", href: "/workspace/tasks", icon: CheckSquare, tone: "#34D399" },
                  { label: "Calendar", desc: "Schedule blocks", href: "/workspace/calendar", icon: CalendarDays, tone: "#C084FC" },
                ],
              },
              {
                index: "03",
                title: "System & Legal",
                icon: ShieldCheck,
                accent: "#34D399",
                links: [
                  { label: "Usage Analytics", desc: "Live telemetry", href: "/workspace/analytics", icon: BarChart3, tone: "#38BDF8" },
                  { label: "Privacy Policy", desc: "Data transparency", href: "/privacy", icon: Lock, tone: "#34D399" },
                  { label: "Terms of Service", desc: "Platform terms", href: "/terms", icon: FileText, tone: "#E6D3B8" },
                  { label: "Security Contact", desc: "security.txt", href: "/.well-known/security.txt", icon: ShieldAlert, tone: "#C084FC", raw: true },
                ],
              },
            ].map((group) => {
              const GroupIcon = group.icon;
              return (
                <div
                  key={group.title}
                  className="rounded-[22px] border border-white/[0.07] bg-gradient-to-b from-white/[0.03] to-white/[0.01] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                >
                  <div className="mb-3 flex items-center justify-between px-1">
                    <div className="inline-flex items-center gap-2 font-mono-tech text-[10px] font-bold uppercase tracking-[0.2em] text-[#E6D3B8]">
                      <span
                        className="flex h-5 w-5 items-center justify-center rounded-md border border-white/10 bg-white/[0.05]"
                        style={{ color: group.accent }}
                      >
                        <GroupIcon className="h-3 w-3" />
                      </span>
                      {group.title}
                    </div>
                    <span className="font-mono-tech text-[9px] tracking-widest text-[#938470]/80">
                      {group.index}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {group.links.map((item) => {
                      const ItemIcon = item.icon;
                      const onTileMove = (e: React.PointerEvent<HTMLElement>) => {
                        if (e.pointerType === "touch") return;
                        const rect = e.currentTarget.getBoundingClientRect();
                        const x = (((e.clientX - rect.left) / Math.max(1, rect.width)) * 100).toFixed(1);
                        const y = (((e.clientY - rect.top) / Math.max(1, rect.height)) * 100).toFixed(1);
                        e.currentTarget.style.setProperty("--lx", `${x}%`);
                        e.currentTarget.style.setProperty("--ly", `${y}%`);
                      };
                      const cls =
                        "group relative flex items-center justify-between gap-2.5 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#100B1D]/75 px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#A855F7]/55 hover:bg-[#17102B]/90 hover:shadow-[0_12px_28px_-14px_rgba(168,85,247,0.65),inset_0_1px_0_rgba(230,211,184,0.14)]";

                      const content = (
                        <>
                          {/* Cursor-tracking liquid spotlight sheen */}
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                            style={{
                              background: `radial-gradient(160px circle at var(--lx, 50%) var(--ly, 50%), ${item.tone}24, transparent 70%)`,
                            }}
                          />
                          {/* Left-edge glowing ignition rail */}
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-0 top-1/2 h-0 w-[3px] -translate-y-1/2 rounded-r-full transition-all duration-300 group-hover:h-7"
                            style={{ backgroundColor: item.tone, boxShadow: `0 0 10px ${item.tone}` }}
                          />

                          <div className="relative z-10 flex min-w-0 items-center gap-2.5">
                            <span
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] transition-all duration-300 group-hover:scale-105 group-hover:border-white/20"
                              style={{ color: item.tone }}
                            >
                              <ItemIcon className="h-3.5 w-3.5" />
                            </span>
                            <div className="min-w-0">
                              <div className="truncate font-heading text-xs font-extrabold tracking-[-0.01em] text-[#FAF5EE] transition-colors group-hover:text-[#E6D3B8]">
                                {item.label}
                              </div>
                              <div className="truncate text-[10px] text-[#938470] transition-colors group-hover:text-[#CCBEA8]">
                                {item.desc}
                              </div>
                            </div>
                          </div>

                          {/* Kinetic dual-arrow launch orb */}
                          <span className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/[0.08] bg-white/[0.03] text-[#938470] transition-all duration-300 group-hover:border-[#A855F7]/50 group-hover:bg-[#A855F7]/18 group-hover:text-[#FAF5EE]">
                            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-4 group-hover:-translate-y-4" />
                            <ArrowUpRight className="absolute h-3.5 w-3.5 -translate-x-4 translate-y-4 transition-transform duration-300 group-hover:translate-x-0 group-hover:translate-y-0" />
                          </span>
                        </>
                      );

                      return item.raw ? (
                        <a key={item.href} href={item.href} onPointerMove={onTileMove} className={cls}>
                          {content}
                        </a>
                      ) : (
                        <Link key={item.href} href={item.href} onPointerMove={onTileMove} className={cls}>
                          {content}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Attribution Strip */}
        <div className="mt-6 flex flex-col items-start justify-between gap-3 text-xs text-[#938470] sm:flex-row sm:items-center">
          <span>© {new Date().getFullYear()} AI Ka Istemaal (AKI). Create. Connect. Organize. Achieve.</span>
          <div className="flex flex-wrap items-center gap-4 font-mono-tech text-[11px]">
            <Link href="/privacy" className="hover:text-[#FAF5EE]">Privacy</Link>
            <Link href="/terms" className="hover:text-[#FAF5EE]">Terms</Link>
            <Link href="/workspace/ai" className="inline-flex items-center gap-1 text-[#C084FC] hover:text-[#E6D3B8]">
              Launch AI Studio <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>

        {/* Signature GPU-Accelerated Spotlight Monumental Wordmark */}
        <div
          ref={wordmarkRef}
          className="relative mt-10 select-none overflow-hidden pt-2 text-center"
        >
          <svg
            viewBox="0 0 1000 150"
            className="mx-auto block h-auto w-full max-w-6xl overflow-visible"
            aria-label="AI KA ISTEMAAL"
            role="img"
          >
            <defs>
              <radialGradient
                ref={spotGradRef}
                id="akiWordmarkSpotlight"
                gradientUnits="userSpaceOnUse"
                cx="500"
                cy="78"
                r="230"
              >
                <stop offset="0%" stopColor="#E6D3B8" stopOpacity="1" />
                <stop offset="35%" stopColor="#C084FC" stopOpacity="0.95" />
                <stop offset="72%" stopColor="#7C3AED" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.06" />
              </radialGradient>
            </defs>

            {/* Base Architectural Outline */}
            <text
              x="500"
              y="124"
              textAnchor="middle"
              fill="transparent"
              stroke="rgba(230, 211, 184, 0.16)"
              strokeWidth="1.2"
              className="font-heading font-black uppercase"
              style={{ fontSize: "118px", letterSpacing: "-0.045em" }}
            >
              AI KA ISTEMAAL
            </text>

            {/* Silky Lerped Spotlight Layer */}
            <text
              ref={spotLayerRef}
              x="500"
              y="124"
              textAnchor="middle"
              fill="url(#akiWordmarkSpotlight)"
              className="font-heading font-black uppercase transition-opacity duration-500"
              style={{ fontSize: "118px", letterSpacing: "-0.045em", opacity: 0.28 }}
            >
              AI KA ISTEMAAL
            </text>
          </svg>
        </div>
      </div>
    </footer>
  );
}
