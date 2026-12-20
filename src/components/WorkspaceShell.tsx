"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import {
  Menu,
  Moon,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { AkiLogo } from "./AkiLogo";
import { CommandPalette } from "./CommandPalette";
import { Navbar3DDock } from "./ui/Navbar3DDock";
import { useWorkspace } from "./WorkspaceContext";
import { MOTION_EASE } from "@/lib/motion";

const PRIMARY_NAV = [
  { href: "/workspace", label: "Hub", match: ["/workspace"] },
  {
    href: "/workspace/apps",
    label: "Apps & Web",
    match: ["/workspace/apps", "/workspace/websites", "/workspace/bookmarks"],
  },
  {
    href: "/workspace/projects",
    label: "Projects",
    match: ["/workspace/projects"],
  },
  {
    href: "/blogs",
    label: "Blogs",
    match: ["/blogs"],
  },
  {
    href: "/workspace/tasks",
    label: "Planner",
    match: ["/workspace/tasks", "/workspace/calendar", "/workspace/goals"],
  },
];

const SUB_NAV_GROUPS: Array<{
  matches: string[];
  links: Array<{ href: string; label: string }>;
}> = [
  {
    matches: ["/workspace/apps", "/workspace/websites", "/workspace/bookmarks"],
    links: [
      { href: "/workspace/apps", label: "My Apps" },
      { href: "/workspace/websites", label: "Websites" },
      { href: "/workspace/bookmarks", label: "Bookmarks" },
    ],
  },
  {
    matches: ["/workspace/tasks", "/workspace/calendar", "/workspace/goals"],
    links: [
      { href: "/workspace/tasks", label: "Tasks" },
      { href: "/workspace/calendar", label: "Calendar" },
      { href: "/workspace/goals", label: "Goals" },
    ],
  },
];

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    settings,
    resources,
    tasks,
    goals,
    calendarEvents,
    paletteOpen,
    setPaletteOpen,
    launchResource,
    toast,
  } = useWorkspace();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [iceTheme, setIceTheme] = useState(false);
  const { scrollYProgress } = useScroll();
  const smoothScrollProgress = useSpring(scrollYProgress, { stiffness: 210, damping: 28, restDelta: 0.001 });

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("aki_website_theme");
    if (savedTheme === "ice") {
      document.documentElement.classList.add("theme-ice");
      setIceTheme(true);
    }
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

  const isNavActive = (item: (typeof PRIMARY_NAV)[number]) => {
    if (item.href === "/workspace") return pathname === "/workspace";
    return item.match.some((m) => pathname.startsWith(m));
  };

  const activeSubGroup = SUB_NAV_GROUPS.find((g) => g.matches.some((m) => pathname.startsWith(m)));
  const isAiStudioRoute = pathname.startsWith("/workspace/ai");

  if (isAiStudioRoute) {
    return (
      <div className="relative h-[100dvh] w-full overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <main id="main-content" className="h-full w-full overflow-hidden">
          {children}
        </main>

        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          resources={resources}
          tasks={tasks}
          goals={goals}
          calendarEvents={calendarEvents}
          onNavigatePath={(href) => router.push(href)}
          onLaunchResource={launchResource}
        />

        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.18 }}
              role="status"
              className="aki-glass-panel fixed bottom-5 right-5 z-50 px-4 py-2.5 text-xs font-medium text-[var(--text-primary)]"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-[#7C3AED] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-[#FAF5EE] focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Scroll-Linked Top Conduit Bar */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: smoothScrollProgress, transformOrigin: "0% 50%" }}
        className="fixed inset-x-0 top-0 z-50 h-[2.5px] bg-gradient-to-r from-[#7C3AED] via-[#A855F7] to-[#E6D3B8] shadow-[0_0_10px_rgba(168,85,247,0.55)]"
      />
      {/* Minimal Global Cursor is provided by SmoothExperienceProvider */}
      {/* Liquid Morphing Ambient Top Wash — Website Atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[440px] overflow-hidden opacity-85"
        style={{
          background: iceTheme
            ? "radial-gradient(ellipse 75% 55% at 50% -10%, rgba(124, 58, 237, 0.14), rgba(214, 191, 163, 0.28) 55%, transparent 85%)"
            : "radial-gradient(ellipse 75% 55% at 50% -10%, rgba(168, 85, 247, 0.2), rgba(230, 211, 184, 0.08) 45%, rgba(124, 58, 237, 0.08) 70%, transparent 90%)",
        }}
      >
        <div
          className="aki-liquid-orb absolute -left-24 -top-24 h-72 w-72 blur-3xl opacity-55"
          style={{ background: "radial-gradient(circle, rgba(168,85,247,0.32), transparent 70%)" }}
        />
        <div
          className="aki-liquid-orb-delayed absolute -right-24 -top-16 h-80 w-80 blur-3xl opacity-45"
          style={{ background: "radial-gradient(circle, rgba(230,211,184,0.22), transparent 70%)" }}
        />
      </div>

      {/* Interactive 3D Floating Website Header + Cute Seated Companion */}
      <header className="sticky top-0 z-30 pointer-events-none px-3 pt-14 pb-1 sm:px-6">
        <Navbar3DDock iceTheme={iceTheme} characterSeatClass="right-[100px] sm:right-[130px] lg:left-[210px] lg:right-auto">
          {/* Brand + Mobile Trigger */}
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <Link href="/" className="focus:outline-none" title="AI Ka Istemaal Home">
              <AkiLogo
                variant="primary"
                tone={iceTheme ? "light" : "dark"}
                size={36}
                showTagline={false}
              />
            </Link>
          </div>

          {/* Horizontal Website Navigation */}
          <nav className="hidden items-center gap-1 whitespace-nowrap lg:flex" aria-label="Main website navigation">
            {PRIMARY_NAV.map((item) => {
              const active = isNavActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative whitespace-nowrap rounded-full px-3.5 py-1.5 font-heading text-[13px] font-bold tracking-[-0.01em] transition-all duration-200 hover:-translate-y-0.5 ${
                    active
                      ? "text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-white/[0.06] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="workspaceNavPill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-b from-[#A855F7]/28 to-[#7C3AED]/15 border border-[#E6D3B8]/30 shadow-[0_6px_14px_-5px_rgba(168,85,247,0.65),inset_0_1px_0_rgba(255,245,232,0.28)]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Utility Actions (Cleanly Padded so Theme Toggle Never Clips) */}
          <div className="flex shrink-0 items-center gap-2 pr-0.5">
            <Link
              href="/workspace/ai"
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                pathname.startsWith("/workspace/ai")
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/18 text-[var(--text-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent-cyan)] hover:border-[var(--accent-primary)]/45"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span className="hidden sm:inline">AI Studio</span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              title={iceTheme ? "Switch to Obsidian Purple" : "Switch to Warm Beige"}
              aria-label="Toggle color mode"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {iceTheme ? <Moon className="h-4 w-4 text-[#7C3AED]" /> : <Sun className="h-4 w-4 text-[#E6D3B8]" />}
            </button>
          </div>
        </Navbar3DDock>

        {/* Clean Contextual Sub-Navigation Pills */}
        {activeSubGroup && (
          <div className="pointer-events-auto mx-auto mt-2 max-w-6xl">
            <div className="inline-flex max-w-full items-center gap-2 overflow-x-auto rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/85 px-3 py-1.5 backdrop-blur-xl shadow-lg">
              {activeSubGroup.links.map((sub) => {
                const active = pathname === sub.href;
                return (
                  <Link
                    key={sub.href}
                    href={sub.href}
                    className={`shrink-0 rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? "bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-[#FAF5EE] font-semibold"
                        : "text-[var(--text-secondary)] hover:bg-white/[0.06] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {sub.label}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex lg:hidden"
          >
            <div className="fixed inset-0 bg-black/65 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
            <motion.aside
              initial={{ x: -270 }}
              animate={{ x: 0 }}
              exit={{ x: -270 }}
              transition={{ duration: 0.2, ease: MOTION_EASE }}
              className="relative z-10 flex w-72 flex-col bg-[var(--bg-secondary)] border-r border-[var(--border-subtle)]"
            >
              <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-4">
                <AkiLogo variant="primary" tone={iceTheme ? "light" : "dark"} size={30} showTagline={false} />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation"
                  className="rounded-lg p-1.5 text-[var(--text-secondary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto p-4 space-y-1">
                {[
                  { href: "/", label: "Welcome Home" },
                  { href: "/workspace", label: "Hub Overview" },
                  { href: "/workspace/ai", label: "AI Command Studio" },
                  { href: "/workspace/apps", label: "My Apps" },
                  { href: "/workspace/websites", label: "Websites" },
                  { href: "/workspace/bookmarks", label: "Bookmarks" },
                  { href: "/workspace/projects", label: "Projects" },
                  { href: "/blogs", label: "Daily Blogs" },
                  { href: "/workspace/tasks", label: "Tasks" },
                  { href: "/workspace/calendar", label: "Calendar" },
                  { href: "/workspace/goals", label: "Goals" },
                ].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={`block rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      pathname === link.href
                        ? "bg-[#9333EA]/18 text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)] hover:bg-white/[0.05]"
                    }`}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Spacious Centered Website Container */}
      <main id="main-content" className="relative z-10 mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.24, ease: MOTION_EASE }}
        >
          {children}
        </motion.div>
      </main>

      {/* Simple Clean Website Footer */}
      <footer className="relative z-10 border-t border-[var(--border-subtle)] mt-12">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-[var(--text-muted)] sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <AkiLogo variant="compact" tone={iceTheme ? "light" : "dark"} size={18} />
            <span>AI Ka Istemaal (AKI) — {settings.tagline}</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/workspace/settings" className="hover:text-[var(--text-primary)]">
              Brand Assets
            </Link>
            <Link href="/workspace/analytics" className="hover:text-[var(--text-primary)]">
              Analytics
            </Link>
            <Link href="/workspace/security" className="hover:text-[var(--text-primary)]">
              Backups &amp; Security
            </Link>
          </div>
        </div>
      </footer>

      {/* Overlays */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        resources={resources}
        tasks={tasks}
        goals={goals}
        calendarEvents={calendarEvents}
        onNavigatePath={(href) => router.push(href)}
        onLaunchResource={launchResource}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.18 }}
            role="status"
            className="aki-glass-panel fixed bottom-5 right-5 z-50 px-4 py-2.5 text-xs font-medium text-[var(--text-primary)]"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
