"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  Compass,
  Cpu,
  Gamepad2,
  Globe,
  GraduationCap,
  Lock,
  LogIn,
  LogOut,
  Menu,
  Moon,
  RotateCcw,
  Send,
  Sparkles,
  Sun,
  Users,
  X,
  Zap,
} from "lucide-react";
import { CalendarEventItem, GoalItem, ResourceItem, TaskItem } from "@/lib/types";
import type { BlogPostItem, SiteUserProfile } from "@/lib/db";
import { AkiLogo } from "./AkiLogo";
import { Badge, Button } from "./ui/primitives";
import { ShowcaseVariant, ShowcaseWindowCard3D } from "./ui/ShowcaseWindowCard3D";
import { Navbar3DDock } from "./ui/Navbar3DDock";
import { AnimatedStatNumber, MagneticWrap } from "./ui/FuturisticEffectsLayer";
import { LatestProjectsSlider } from "./ui/LatestProjectsSlider";
import { LatestBlogsSection } from "./ui/LatestBlogsSection";
import { MOTION_EASE } from "@/lib/motion";

const LandingScene3D = dynamic(() => import("./LandingScene3D").then((m) => m.LandingScene3D), {
  ssr: false,
});
const AkiCompanion = dynamic(() => import("./AkiCompanion").then((m) => m.AkiCompanion), {
  ssr: false,
});
const AuthModal = dynamic(() => import("./AuthModal").then((m) => m.AuthModal), {
  ssr: false,
});
const VisualAtlasSection = dynamic(
  () => import("./ui/VisualAtlasSection").then((m) => m.VisualAtlasSection),
  { ssr: true }
);
const WorkflowChronicleSection = dynamic(
  () => import("./ui/WorkflowChronicleSection").then((m) => m.WorkflowChronicleSection),
  { ssr: true }
);
const UniqueAkiFooter = dynamic(
  () => import("./ui/UniqueAkiFooter").then((m) => m.UniqueAkiFooter),
  { ssr: true }
);

interface LandingPageProps {
  resources: ResourceItem[];
  blogs: BlogPostItem[];
  tasks: TaskItem[];
  goals: GoalItem[];
  events: CalendarEventItem[];
  stats: {
    resourcesCount: number;
    projectsCount: number;
    coursesCount: number;
    tasksOpenCount: number;
  };
}

interface AiResponsePayload {
  intent: string;
  reply: string;
  actions: Array<{
    id: string;
    title: string;
    subtitle: string;
    badge: string;
    href: string;
    externalUrl?: string;
  }>;
}

const AI_PROMPTS = [
  "Summarize my workspace",
  "What should I focus on next?",
  "Find my dev tools",
  "Check upcoming schedule",
];

// Exactly 6 requested core cards: Web Apps, Websites, Games, Social Media, Skills & Course
const SECTIONS: Array<{
  variant: ShowcaseVariant;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  href: string;
  urlLabel: string;
  previewEyebrow: string;
  previewHeadline: string;
  previewSubtext: string;
  color: string;
  statusLabel: string;
  statusTone: "emerald" | "purple" | "beige";
  primaryLabel: string;
  tags: Array<{ label: string; color: string }>;
  span: string;
}> = [
  {
    variant: "webapps",
    icon: Compass,
    title: "Web Apps",
    desc: "One-click launch deck for daily cloud tools, AI interfaces, and web workspaces.",
    href: "/workspace/apps",
    urlLabel: "https://aki.os/web-apps",
    previewEyebrow: "AKI Web Apps",
    previewHeadline: "Build. Launch. Flow.",
    previewSubtext: "Instant cloud app deck with pinned tools & categories.",
    color: "#A855F7",
    statusLabel: "Launchpad",
    statusTone: "purple",
    primaryLabel: "Open Dock",
    tags: [
      { label: "Cloud Deck", color: "#61DAFB" },
      { label: "Favorites", color: "#A855F7" },
      { label: "One-Click", color: "#34D399" },
      { label: "Search", color: "#E6D3B8" },
    ],
    span: "lg:col-span-1",
  },
  {
    variant: "websites",
    icon: Globe,
    title: "Websites",
    desc: "A clean visual website library replacing dozens of scattered browser tabs.",
    href: "/workspace/websites",
    urlLabel: "https://aki.os/websites",
    previewEyebrow: "AKI Websites",
    previewHeadline: "Organize. Pin. Visit.",
    previewSubtext: "Curated domain vault with fast preview cards.",
    color: "#B08D63",
    statusLabel: "Curated",
    statusTone: "beige",
    primaryLabel: "Visit Library",
    tags: [
      { label: "Bookmarked", color: "#E6D3B8" },
      { label: "Favicons", color: "#A855F7" },
      { label: "Folders", color: "#38BDF8" },
      { label: "Fast Open", color: "#34D399" },
    ],
    span: "lg:col-span-1",
  },
  {
    variant: "games",
    icon: Gamepad2,
    title: "Games",
    desc: "Browser arenas and installed PC / Steam titles organized with playtime logs.",
    href: "/workspace/games",
    urlLabel: "https://aki.os/games",
    previewEyebrow: "AKI Gaming",
    previewHeadline: "Play. Track. Win.",
    previewSubtext: "Browser games and desktop titles in one arcade hub.",
    color: "#38BDF8",
    statusLabel: "Arcade Mode",
    statusTone: "emerald",
    primaryLabel: "Enter Arena",
    tags: [
      { label: "PC & Steam", color: "#A855F7" },
      { label: "Browser Play", color: "#38BDF8" },
      { label: "Playtime", color: "#34D399" },
      { label: "Collection", color: "#E6D3B8" },
    ],
    span: "lg:col-span-1",
  },
  {
    variant: "social",
    icon: Users,
    title: "Social Media",
    desc: "Creator handles, social profiles, quick copy, and your encrypted session vault.",
    href: "/workspace/social",
    urlLabel: "https://aki.os/social",
    previewEyebrow: "AKI Social Hub",
    previewHeadline: "Connect. Share. Sync.",
    previewSubtext: "Manage handles, creator channels, and secure logins.",
    color: "#C084FC",
    statusLabel: "Synced",
    statusTone: "purple",
    primaryLabel: "Open Network",
    tags: [
      { label: "Profiles", color: "#C084FC" },
      { label: "Vault Lock", color: "#34D399" },
      { label: "Quick Copy", color: "#E6D3B8" },
      { label: "Handles", color: "#38BDF8" },
    ],
    span: "lg:col-span-1",
  },
  {
    variant: "skills",
    icon: BrainCircuit,
    title: "Skills",
    desc: "Track hands-on technical skills, focus milestones, and measurable growth.",
    href: "/workspace/goals",
    urlLabel: "https://aki.os/skills",
    previewEyebrow: "AKI Skills",
    previewHeadline: "Practice. Measure. Grow.",
    previewSubtext: "Milestone progress tracking paired with focus timers.",
    color: "#E6D3B8",
    statusLabel: "Lvl Tracked",
    statusTone: "beige",
    primaryLabel: "Boost Skills",
    tags: [
      { label: "Milestones", color: "#E6D3B8" },
      { label: "Focus Timer", color: "#A855F7" },
      { label: "Progress", color: "#34D399" },
      { label: "Analytics", color: "#38BDF8" },
    ],
    span: "lg:col-span-1",
  },
  {
    variant: "courses",
    icon: GraduationCap,
    title: "Course",
    desc: "Monitor course lessons, documentation portals, and technical study notes.",
    href: "/workspace/courses",
    urlLabel: "https://aki.os/courses",
    previewEyebrow: "AKI Learning",
    previewHeadline: "Learn. Master. Ship.",
    previewSubtext: "Structured course modules, notes, and completion stats.",
    color: "#34D399",
    statusLabel: "In Study",
    statusTone: "emerald",
    primaryLabel: "Start Study",
    tags: [
      { label: "Modules", color: "#A855F7" },
      { label: "Study Notes", color: "#E6D3B8" },
      { label: "Roadmaps", color: "#38BDF8" },
      { label: "Ready", color: "#34D399" },
    ],
    span: "lg:col-span-1",
  },
];

const MARQUEE_TOKENS = [
  "NEURAL WORKSPACE",
  "3D SPATIAL DECK",
  "AES-256-GCM VAULT",
  "INSTANT INTENT ENGINE",
  "SQLITE WAL CORE",
  "CREATE • CONNECT • ORGANIZE • ACHIEVE",
];

export function LandingPage({ resources, blogs, stats }: LandingPageProps) {
  const pageRef = useRef<HTMLDivElement | null>(null);
  const auroraRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 210, damping: 28, restDelta: 0.001 });
  const [iceTheme, setIceTheme] = useState(false);
  const [show3D, setShow3D] = useState(false);
  const [scrolledNav, setScrolledNav] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [activeNavSection, setActiveNavSection] = useState<string>("#ai-engine");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AiResponsePayload | null>(null);
  const [logoReplay, setLogoReplay] = useState(0);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [siteUser, setSiteUser] = useState<SiteUserProfile | null>(null);

  // Restore persistent user session (stays logged in until manual logout)
  useEffect(() => {
    let active = true;
    fetch("/api/user-auth", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { authenticated?: boolean; user?: SiteUserProfile | null } | null) => {
        if (active && data?.authenticated && data.user) {
          setSiteUser(data.user);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSiteLogout = async () => {
    await fetch("/api/user-auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    setSiteUser(null);
  };

  useEffect(() => {
    const saved = window.localStorage.getItem("aki_website_theme");
    if (saved === "ice") {
      document.documentElement.classList.add("theme-ice");
      setIceTheme(true);
    }

    const onScroll = () => {
      const next = window.scrollY > 36;
      setScrolledNav((prev) => (prev === next ? prev : next));
      const ids = ["visual-atlas", "latest-blogs", "features", "latest-projects", "ai-engine"];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 240) {
            setActiveNavSection(`#${id}`);
            break;
          }
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // Defer heavy 3D WebGL mount until after critical above-the-fold typography & layout paint
    let idleId: number | null = null;
    let timerId: number | null = null;
    const idleWin = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && window.innerWidth >= 640) {
      if (idleWin.requestIdleCallback) {
        idleId = idleWin.requestIdleCallback(() => setShow3D(true), { timeout: 220 });
      } else {
        timerId = window.setTimeout(() => setShow3D(true), 120);
      }
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      if (idleId !== null) idleWin.cancelIdleCallback?.(idleId);
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, []);

  // GSAP Hero Choreography, Liquid Parallax & Futuristic Scroll Scrubs
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from(".gsap-line-mask", {
        yPercent: 115,
        opacity: 0,
        duration: 0.85,
        stagger: 0.11,
        ease: "power4.out",
        clearProps: "transform",
      });

      gsap.from(".gsap-hero-stagger", {
        y: 22,
        opacity: 0,
        duration: 0.72,
        stagger: 0.08,
        delay: 0.18,
        ease: "power3.out",
        clearProps: "transform",
      });

      gsap.from(".gsap-tech-chip", {
        y: 16,
        scale: 0.9,
        opacity: 0,
        duration: 0.48,
        stagger: 0.055,
        ease: "back.out(1.6)",
        clearProps: "transform",
        scrollTrigger: {
          trigger: "#tech-stack-bar",
          start: "top 92%",
          once: true,
        },
      });

      gsap.from(".gsap-section-reveal", {
        y: 24,
        opacity: 0,
        duration: 0.7,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: "#features",
          start: "top 86%",
          once: true,
        },
      });

      // Scroll-scrubbed parallax drift on the decorative liquid orbs
      gsap.to(".gsap-liquid-parallax", {
        y: -75,
        scale: 1.08,
        ease: "none",
        scrollTrigger: {
          trigger: "#hero-section",
          start: "top top",
          end: "bottom top",
          scrub: 0.9,
        },
      });

      // Attention-grabbing rise-up onto screen as user scrolls down toward Latest Projects
      gsap.fromTo(
        ".gsap-preview-stage",
        { y: 74, rotateX: 12, scale: 0.92, opacity: 0.35 },
        {
          y: 0,
          rotateX: 0,
          scale: 1,
          opacity: 1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: "#latest-projects",
            start: "top 95%",
            end: "top 42%",
            scrub: 0.75,
          },
        }
      );

      // Scroll-triggered telemetry metrics strip
      gsap.from(".gsap-telemetry-card", {
        y: 22,
        scale: 0.94,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: "power2.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: "#telemetry-strip",
          start: "top 86%",
          once: true,
        },
      });

      // Staggered 3D oblique futuristic Bento cards reveal
      gsap.from(".gsap-bento-card", {
        y: 46,
        rotateX: 16,
        rotateY: -5,
        scale: 0.92,
        opacity: 0,
        duration: 0.72,
        stagger: 0.07,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: "#features",
          start: "top 82%",
          once: true,
        },
      });

      // Horizon bottom CTA glide
      gsap.from(".gsap-horizon-cta", {
        y: 28,
        opacity: 0,
        scale: 0.97,
        duration: 0.72,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: ".gsap-horizon-cta",
          start: "top 88%",
          once: true,
        },
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  const toggleTheme = () => {
    setIceTheme((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add("theme-ice");
        window.localStorage.setItem("aki_website_theme", "ice");
      } else {
        document.documentElement.classList.remove("theme-ice");
        window.localStorage.setItem("aki_website_theme", "midnight");
      }
      return next;
    });
  };

  const runAiCommand = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) return;
    setAiInput(trimmed);
    setAiLoading(true);
    try {
      const res = await fetch("/api/ai/command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });
      if (res.ok) {
        const data = (await res.json()) as AiResponsePayload;
        setAiResult(data);
      }
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div ref={pageRef} className="relative min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-[#7C3AED] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-[#FAF5EE] focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Futuristic Scroll-Linked Top Conduit Bar */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: smoothProgress, transformOrigin: "0% 50%" }}
        className="fixed inset-x-0 top-0 z-50 h-[3px] bg-gradient-to-r from-[#7C3AED] via-[#A855F7] to-[#E6D3B8] shadow-[0_0_12px_rgba(168,85,247,0.65)]"
      />

      {/* Interactive 3D Floating Command Navbar + Cute Seated Companion (Fixed over Seamless Hero Backdrop) */}
      <header className="fixed inset-x-0 top-0 z-40 pointer-events-none px-3 pt-12 pb-1 sm:px-6 transition-all duration-300">
        <Navbar3DDock iceTheme={iceTheme} scrolled={scrolledNav}>
          <Link href="/" className="group flex shrink-0 items-center gap-2 focus:outline-none">
            <AkiLogo variant="primary" tone={iceTheme ? "light" : "dark"} size={scrolledNav ? 34 : 38} showTagline={false} />
            <span className="hidden h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)] animate-pulse lg:inline-block" title="AKI Online" />
          </Link>

          <nav
            aria-label="Primary navigation"
            onMouseLeave={() => setHoveredNav(null)}
            className="hidden items-center gap-1 whitespace-nowrap font-heading text-sm font-bold tracking-[-0.01em] text-[var(--text-secondary)] md:flex"
          >
            {[
              { href: "#ai-engine", label: "AI Engine", icon: Cpu, external: false },
              { href: "#latest-projects", label: "Projects", icon: Zap, external: false },
              { href: "#features", label: "Explore", icon: Sparkles, external: false },
              { href: "#visual-atlas", label: "Visuals", icon: Globe, external: false },
              { href: "/blogs", label: "Blogs", icon: Compass, external: true },
            ].map((item) => {
              const NavIcon = item.icon;
              const isHighlighted = (hoveredNav ?? activeNavSection) === item.href;
              const inner = (
                <>
                  {isHighlighted && (
                    <motion.span
                      layoutId="landingNav3DPill"
                      transition={{ type: "spring", stiffness: 440, damping: 30 }}
                      className="absolute inset-0 rounded-full border border-[#E6D3B8]/40 bg-gradient-to-b from-[#A855F7]/38 to-[#7C3AED]/20 shadow-[0_8px_18px_-6px_rgba(168,85,247,0.8),inset_0_1px_0_rgba(255,245,232,0.34)]"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <NavIcon
                      className={`h-3.5 w-3.5 transition-all duration-200 ${
                        isHighlighted ? "text-[#E6D3B8] scale-110" : "text-[var(--text-muted)] group-hover:text-[#C084FC]"
                      }`}
                    />
                    {item.label}
                  </span>
                </>
              );
              const cls = `group relative rounded-full px-3.5 py-1.5 transition-all duration-200 hover:-translate-y-0.5 hover:text-[var(--text-primary)] ${
                isHighlighted ? "text-[#FAF5EE]" : ""
              }`;
              return item.external ? (
                <Link
                  key={item.href}
                  href={item.href}
                  onPointerEnter={() => setHoveredNav(item.href)}
                  onMouseEnter={() => setHoveredNav(item.href)}
                  className={cls}
                >
                  {inner}
                </Link>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setActiveNavSection(item.href)}
                  onPointerEnter={() => setHoveredNav(item.href)}
                  onMouseEnter={() => setHoveredNav(item.href)}
                  className={cls}
                >
                  {inner}
                </a>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              title={iceTheme ? "Switch to Obsidian Purple" : "Switch to Warm Beige"}
              aria-label="Toggle color mode"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] shadow-[0_4px_12px_-4px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.16)] transition-all hover:-translate-y-0.5 hover:border-[var(--accent-primary)]/45 hover:text-[var(--text-primary)] cursor-pointer"
            >
              {iceTheme ? <Moon className="h-4 w-4 text-[#7C3AED]" /> : <Sun className="h-4 w-4 text-[#E6D3B8]" />}
            </button>
            {siteUser ? (
              <div className="hidden items-center gap-1.5 rounded-full border border-[#A855F7]/35 bg-[var(--bg-surface)]/90 pl-2.5 pr-1.5 py-1 sm:inline-flex">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#7C3AED] to-[#A855F7] font-heading text-[11px] font-black text-[#FAF5EE]">
                  {siteUser.displayName.slice(0, 1).toUpperCase()}
                </span>
                <span className="max-w-[96px] truncate font-heading text-xs font-bold text-[var(--text-primary)]">
                  {siteUser.displayName}
                </span>
                <button
                  type="button"
                  onClick={() => void handleSiteLogout()}
                  title="Log Out"
                  aria-label="Log Out"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 cursor-pointer transition-colors"
                >
                  <LogOut className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="hidden items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)]/90 px-3.5 py-1.5 font-heading text-xs font-bold text-[var(--text-primary)] transition-all hover:-translate-y-0.5 hover:border-[#A855F7]/65 hover:bg-[#7C3AED]/18 cursor-pointer sm:inline-flex"
              >
                <LogIn className="h-3.5 w-3.5 text-[#C084FC]" />
                Log In
              </button>
            )}
            <MagneticWrap strength={0.18}>
              <Link href="/workspace" className="hidden sm:inline-block">
                <Button
                  size="sm"
                  className="aki-liquid-btn rounded-full bg-gradient-to-r from-[#7C3AED] via-[#9333EA] to-[#A855F7] border border-[#E6D3B8]/35 text-[#FAF5EE] font-semibold shadow-[0_8px_20px_-6px_rgba(147,51,234,0.65)] whitespace-nowrap"
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Enter Your Workspace
                </Button>
              </Link>
            </MagneticWrap>
            <button
              type="button"
              onClick={() => setMobileNavOpen((o) => !o)}
              aria-label={mobileNavOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileNavOpen}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] md:hidden cursor-pointer"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </Navbar3DDock>

        {/* Animated Mobile Navigation Overlay */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2, ease: MOTION_EASE }}
              className="pointer-events-auto aki-glass-panel mx-auto mt-2 max-w-6xl p-4 md:hidden"
            >
              <div className="grid grid-cols-2 gap-2 text-sm font-medium">
                <a
                  href="#ai-engine"
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2.5 text-[var(--text-primary)]"
                >
                  AI Engine
                </a>
                <a
                  href="#latest-projects"
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2.5 text-[var(--text-primary)]"
                >
                  Projects
                </a>
                <a
                  href="#features"
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2.5 text-[var(--text-primary)]"
                >
                  Explore
                </a>
                <Link
                  href="/blogs"
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2.5 text-[var(--text-primary)]"
                >
                  Blogs
                </Link>
              </div>
              <div className="mt-3 flex flex-col gap-2">
                {siteUser ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      void handleSiteLogout();
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-rose-500/35 bg-rose-500/15 py-2.5 font-heading text-xs font-bold text-rose-300"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Log Out ({siteUser.displayName})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      setAuthModalOpen(true);
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] py-2.5 font-heading text-xs font-bold text-[var(--text-primary)]"
                  >
                    <LogIn className="h-3.5 w-3.5 text-[#C084FC]" /> Log In / Sign Up
                  </button>
                )}
                <Link href="/workspace" onClick={() => setMobileNavOpen(false)} className="block">
                  <Button
                    className="w-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-[#FAF5EE] font-semibold"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Enter Your Workspace
                  </Button>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* AI-Expert Hero Section with GPU Morphing Backdrop & Parallax */}
      <main id="main-content">
      <section
        id="hero-section"
        onPointerMove={(e) => {
          const el = auroraRef.current;
          if (!el || e.pointerType === "touch") return;
          const rect = e.currentTarget.getBoundingClientRect();
          const x = (((e.clientX - rect.left) / Math.max(1, rect.width)) * 100).toFixed(1);
          const y = (((e.clientY - rect.top) / Math.max(1, rect.height)) * 100).toFixed(1);
          el.style.setProperty("--ax", `${x}%`);
          el.style.setProperty("--ay", `${y}%`);
        }}
        className="relative overflow-hidden border-b border-[var(--border-subtle)]"
      >
        {/* Visible Plasma Depth Orbs */}
        <div aria-hidden="true" className="gsap-liquid-parallax pointer-events-none absolute inset-0 overflow-hidden opacity-85">
          <div
            className="aki-liquid-orb absolute -left-24 top-10 h-96 w-96 blur-3xl"
            style={{
              background: iceTheme
                ? "radial-gradient(circle, rgba(124,58,237,0.18), rgba(214,191,163,0.16), transparent 72%)"
                : "radial-gradient(circle, rgba(168,85,247,0.32), rgba(124,58,237,0.14), transparent 72%)",
            }}
          />
          <div
            className="aki-liquid-orb-delayed absolute -right-24 top-24 h-[28rem] w-[28rem] blur-3xl"
            style={{
              background: iceTheme
                ? "radial-gradient(circle, rgba(214,191,163,0.36), rgba(147,51,234,0.12), transparent 72%)"
                : "radial-gradient(circle, rgba(230,211,184,0.18), rgba(168,85,247,0.16), transparent 72%)",
            }}
          />
        </div>

        <div
          ref={auroraRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-95 transition-opacity duration-300"
          style={{
            background: iceTheme
              ? "radial-gradient(680px circle at var(--ax, 50%) var(--ay, 24%), rgba(124,58,237,0.12), rgba(214,191,163,0.22) 45%, transparent 76%)"
              : "radial-gradient(720px circle at var(--ax, 50%) var(--ay, 24%), rgba(168,85,247,0.22), rgba(230,211,184,0.11) 42%, rgba(124,58,237,0.1) 66%, transparent 82%)",
          }}
        />
        {show3D && <LandingScene3D iceTheme={iceTheme} />}

        <div className="relative z-10 mx-auto max-w-6xl px-4 pb-20 pt-32 sm:px-8 sm:pt-36 sm:pb-24">
          <div className="mx-auto max-w-4xl text-center">
            {/* Click-to-Replay Official Crest Pill */}
            <div className="gsap-hero-stagger mb-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setLogoReplay((n) => n + 1)}
                title="Replay AKI logo reveal"
                className="aki-liquid-btn group inline-flex items-center gap-3 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)]/85 px-4 py-1.5 backdrop-blur-md hover:border-[#A855F7]/65 transition-all cursor-pointer shadow-lg shadow-[#9333EA]/10"
              >
                <AkiLogo
                  key={logoReplay}
                  variant="primary"
                  tone={iceTheme ? "light" : "dark"}
                  size={40}
                  animated
                  showTagline={false}
                />
                <span className="inline-flex items-center gap-1 rounded-full bg-[#9333EA]/18 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
                  <RotateCcw className="h-2.5 w-2.5 transition-transform group-hover:-rotate-90" /> Replay
                </span>
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6D3B8]/25 bg-[#E6D3B8]/10 px-3 py-1.5 font-mono-tech text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-cyan)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#A855F7] animate-pulse" />
                PERSONAL DIGITAL OS // V2.0
              </span>
            </div>

            <h1 className="type-display uppercase tracking-[-0.045em]">
              <span className="block overflow-hidden">
                <span className="gsap-line-mask block">YOUR ENTIRE</span>
              </span>
              <span className="block overflow-hidden">
                <span className="gsap-line-mask block">DIGITAL WORLD.</span>
              </span>
              <span className="block overflow-hidden">
                <motion.span
                  animate={{ backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
                  transition={{ duration: 7, repeat: Infinity, ease: "linear" }}
                  style={{ backgroundSize: "220% 220%" }}
                  className="gsap-line-mask mt-1 inline-block bg-gradient-to-r from-[#E6D3B8] via-[#C084FC] to-[#7C3AED] bg-clip-text text-transparent"
                >
                  ONE COMMAND.
                </motion.span>
              </span>
            </h1>

            <p className="gsap-hero-stagger mx-auto mt-6 max-w-2xl text-base font-medium leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              Intelligent spatial orchestration uniting your web apps, projects, games, courses, and encrypted vault—driven
              by GSAP choreography, 3D WebGL, liquid glass surfaces, and instant local AI routing.
            </p>

            <div className="gsap-hero-stagger mt-7 flex flex-wrap items-center justify-center gap-3">
              <MagneticWrap>
                <Link href="/workspace">
                  <Button
                    size="lg"
                    className="aki-liquid-btn rounded-full bg-gradient-to-r from-[#7C3AED] via-[#9333EA] to-[#A855F7] border border-[#E6D3B8]/35 px-7 text-[#FAF5EE] font-semibold shadow-lg shadow-[#9333EA]/30 hover:scale-[1.03] transition-transform"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Enter Your Workspace
                  </Button>
                </Link>
              </MagneticWrap>
              <MagneticWrap strength={0.18}>
                <a href="#features">
                  <Button variant="outline" size="lg" className="aki-liquid-btn rounded-full px-7 hover:scale-[1.02] transition-transform">
                    Explore Features
                  </Button>
                </a>
              </MagneticWrap>
            </div>
          </div>

          {/* Interactive Local AI Command Intelligence Bar */}
          <div id="ai-engine" className="gsap-hero-stagger mx-auto mt-10 max-w-2xl">
            <div className="aki-glass-panel p-2 sm:p-2.5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runAiCommand(aiInput);
                }}
                className="flex items-center gap-2 rounded-[14px] bg-[var(--bg-secondary)]/90 px-3.5 py-2"
              >
                <BrainCircuit className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                <input
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder="Ask AKI AI: 'Summarize my workspace' or 'Find my dev tools'..."
                  aria-label="Ask AKI AI assistant"
                  className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
                />
                <Button
                  type="submit"
                  size="sm"
                  loading={aiLoading}
                  className="rounded-full bg-gradient-to-r from-[#7C3AED] to-[#A855F7] border border-[#E6D3B8]/30 text-[#FAF5EE] font-semibold px-3.5"
                  rightIcon={<Send className="h-3 w-3" />}
                >
                  Ask
                </Button>
              </form>

              {/* Smart Prompt Chips + Full Studio Shortcut */}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 px-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {AI_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void runAiCommand(prompt)}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-2.5 py-1 text-[11px] text-[var(--text-secondary)] hover:border-[#A855F7]/50 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      <Sparkles className="h-2.5 w-2.5 text-[var(--accent-primary)]" />
                      {prompt}
                    </button>
                  ))}
                </div>
                <Link
                  href="/workspace/ai"
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/12 px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/20 transition-colors"
                >
                  Open Full AI Studio <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>

              {/* Streaming-Style AI Synthesis Result */}
              <AnimatePresence>
                {aiResult && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="mt-2.5 rounded-[14px] border border-[#A855F7]/30 bg-[var(--bg-surface)]/90 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-wider text-[var(--accent-cyan)]">
                        <Zap className="h-3 w-3" /> {aiResult.intent.replace("_", " ")}
                      </span>
                      <button
                        type="button"
                        onClick={() => setAiResult(null)}
                        className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-primary)]">{aiResult.reply}</p>
                    {aiResult.actions.length > 0 && (
                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {aiResult.actions.map((act) => (
                          <Link
                            key={act.id}
                            href={act.href}
                            className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 hover:border-[#A855F7]/50 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold text-[var(--text-primary)]">{act.title}</div>
                              <div className="truncate text-[11px] text-[var(--text-secondary)]">{act.subtitle}</div>
                            </div>
                            <Badge tone="cyan">{act.badge}</Badge>
                          </Link>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Auto-Sliding Latest Projects Showcase (Empty Until Uploaded from /admin) */}
          <LatestProjectsSlider embedded projects={resources.filter((r) => r.domain === "software_project")} />

          {/* Modern AI-Expert Engineering Stack Bar */}
          <div id="tech-stack-bar" className="mx-auto mt-10 flex max-w-4xl flex-wrap items-center justify-center gap-2.5 text-xs text-[var(--text-secondary)]">
            {[
              { icon: Cpu, label: "Local Intent Engine" },
              { icon: Sparkles, label: "GSAP + Motion" },
              { icon: Globe, label: "Three.js WebGL" },
              { icon: Lock, label: "AES-256-GCM Vault" },
              { icon: Zap, label: "SQLite WAL Core" },
            ].map((tech) => {
              const Icon = tech.icon;
              return (
                <motion.span
                  key={tech.label}
                  whileHover={{ y: -3, scale: 1.04 }}
                  transition={{ type: "spring", stiffness: 420, damping: 24 }}
                  className="gsap-tech-chip aki-liquid-btn inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-3.5 py-1.5 backdrop-blur-md"
                >
                  <Icon className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  {tech.label}
                </motion.span>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dual Counter-Flowing Kinetic Ticker Ribbon */}
      <section
        id="kinetic-ribbon"
        aria-hidden="true"
        className="aki-marquee-fade space-y-2 overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] py-4"
      >
        <div className="aki-marquee-track items-center gap-8">
          {[...MARQUEE_TOKENS, ...MARQUEE_TOKENS].map((token, idx) => (
            <span
              key={`${token}-${idx}`}
              className="inline-flex items-center gap-3 whitespace-nowrap font-heading text-xs font-extrabold uppercase tracking-[0.24em] text-[var(--accent-primary)]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-[#A855F7] to-[#E6D3B8]" />
              {token}
            </span>
          ))}
        </div>
        <div className="aki-marquee-track-reverse items-center gap-8 opacity-75">
          {[...MARQUEE_TOKENS, ...MARQUEE_TOKENS].reverse().map((token, idx) => (
            <span
              key={`rev-${token}-${idx}`}
              className="inline-flex items-center gap-3 whitespace-nowrap font-mono-tech text-[11px] font-semibold uppercase tracking-[0.26em] text-[var(--text-secondary)]"
            >
              <span className="h-1 w-1 rounded-full bg-[#E6D3B8]" />
              {token}
            </span>
          ))}
        </div>
      </section>

      {/* Single Compact Command Telemetry Strip (Unified HUD Bar) */}
      <section id="telemetry-strip" className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8">
          <div className="gsap-telemetry-card aki-glass-panel grid grid-cols-2 divide-y divide-[var(--border-subtle)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="p-4 sm:px-6">
              <div className="font-mono-tech text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">Indexed Assets</div>
              <div className="mt-1 font-heading text-2xl font-extrabold text-[var(--accent-primary)]">
                <AnimatedStatNumber value={stats.resourcesCount} />
              </div>
            </div>
            <div className="p-4 sm:px-6">
              <div className="font-mono-tech text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">Active Projects</div>
              <div className="mt-1 font-heading text-2xl font-extrabold text-[var(--accent-cyan)]">
                <AnimatedStatNumber value={stats.projectsCount} />
              </div>
            </div>
            <div className="p-4 sm:px-6">
              <div className="font-mono-tech text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">Learning Track</div>
              <div className="mt-1 font-heading text-2xl font-extrabold text-[var(--accent-lavender)]">
                <AnimatedStatNumber value={stats.coursesCount} />
              </div>
            </div>
            <div className="p-4 sm:px-6">
              <div className="font-mono-tech text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">Vault Encryption</div>
              <div className="mt-1 font-heading text-2xl font-extrabold text-[var(--accent-cyan)]">AES-256</div>
            </div>
          </div>
        </div>
      </section>

      {/* Compact 6-Card Bento Architecture */}
      <section id="features" className="aki-defer-section mx-auto max-w-6xl px-4 py-16 sm:px-8">
        <div className="gsap-section-reveal max-w-2xl">
          <span className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)]">
            <Sparkles className="h-3.5 w-3.5" /> Explore AKI Architecture
          </span>
          <h2 className="mt-2 font-heading text-3xl font-black tracking-[-0.04em] sm:text-5xl">
            Every core hub, kept clean &amp; focused.
          </h2>
          <p className="mt-2.5 type-body">
            Web Apps, Websites, Games, Social Media, Skills, and Course—neatly organized without clutter.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {SECTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className={`gsap-bento-card ${item.span}`}>
                <ShowcaseWindowCard3D
                  variant={item.variant}
                  title={item.title}
                  description={item.desc}
                  urlLabel={item.urlLabel}
                  liveBadge="Live"
                  statusLabel={item.statusLabel}
                  statusTone={item.statusTone}
                  accentColor={item.color}
                  previewEyebrow={item.previewEyebrow}
                  previewHeadline={item.previewHeadline}
                  previewSubtext={item.previewSubtext}
                  icon={<Icon className="h-5 w-5" />}
                  tags={item.tags}
                  primaryLabel={item.primaryLabel}
                  primaryHref={item.href}
                  secondaryLabel="3D Turn"
                />
              </div>
            );
          })}
        </div>

        <div className="gsap-horizon-cta mt-14 aki-glass-panel flex flex-col items-start justify-between gap-6 p-8 sm:flex-row sm:items-center">
          <div>
            <div className="text-xs font-medium text-[var(--accent-cyan)]">
              {stats.resourcesCount} resources • {stats.projectsCount} projects • {stats.coursesCount} courses ready
            </div>
            <h3 className="mt-1 font-heading text-xl font-extrabold tracking-[-0.025em] sm:text-2xl">
              Step into AI Ka Istemaal and organize everything in one place.
            </h3>
          </div>
          <MagneticWrap strength={0.2}>
            <Link href="/workspace">
              <Button
                size="lg"
                className="aki-liquid-btn rounded-full bg-gradient-to-r from-[#7C3AED] via-[#9333EA] to-[#A855F7] border border-[#E6D3B8]/35 px-6 text-[#FAF5EE] font-semibold"
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Enter Your Workspace
              </Button>
            </Link>
          </MagneticWrap>
        </div>
      </section>

      {/* Architectural Horizon Divider */}
      <div aria-hidden="true" className="relative h-px w-full bg-gradient-to-r from-transparent via-[#A855F7]/45 to-transparent" />

      {/* Daily Blogs Showcase on Main Page */}
      <div className="aki-defer-section">
        <LatestBlogsSection blogs={blogs} />
      </div>

      {/* Act II: Interactive Visual Atlas & Animated Media Gallery */}
      <div className="aki-defer-section">
        <VisualAtlasSection />
      </div>

      {/* Act III & IV: Execution Chronicle Flow & Engineering FAQ */}
      <div className="aki-defer-section">
        <WorkflowChronicleSection />
      </div>
      </main>

      {/* Signature Unique Interactive AKI Footer */}
      <div className="aki-defer-section">
        <UniqueAkiFooter iceTheme={iceTheme} />
      </div>

      {/* Fixed Lower-Left Real-Life Cute Character (Moves Along With Scroll, No Box) */}
      <AkiCompanion iceTheme={iceTheme} />

      {/* Animated Dual-Section OTP Log In / Sign Up Popup */}
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(user) => setSiteUser(user)}
      />
    </div>
  );
}
