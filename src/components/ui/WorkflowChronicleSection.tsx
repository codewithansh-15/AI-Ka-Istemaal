"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  ChevronDown,
  Cpu,
  Database,
  Layers,
  Lock,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import { MOTION_EASE } from "@/lib/motion";

const CHRONICLE_STEPS = [
  {
    id: "capture",
    step: "01",
    title: "Capture Your Entire Ecosystem",
    summary:
      "Save web apps, bookmarks, PC & browser games, courses, software repos, and social links into typed SQLite collections—no messy browser tab bloat.",
    command: "$ aki capture --hub websites,apps,games,courses",
    latency: "1.4 ms write",
    badge: "SQLite WAL Index",
    image: "/visuals/aki-studio-horizon.jpg",
    highlights: ["Typed domains & tags", "Idempotent API writes", "Soft-delete & instant restore"],
    icon: Layers,
    href: "/workspace/apps",
  },
  {
    id: "route",
    step: "02",
    title: "Local AI Intent Routing",
    summary:
      "Ask natural questions right from the command deck or full AI Studio. AKI searches your live database, summarizes projects, and surfaces direct launch cards with zero external API keys.",
    command: "$ aki ai --prompt \"Find my dev tools & active tasks\"",
    latency: "4.8 ms route",
    badge: "Zero External Keys",
    image: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80",
    highlights: ["Zero-key deterministic intelligence", "Conversation memory isolated per user", "File upload & inspection ready"],
    icon: Cpu,
    href: "/workspace/ai",
  },
  {
    id: "shield",
    step: "03",
    title: "Zero-Trust Vault & Session Armor",
    summary:
      "Sensitive credentials stay sealed with AES-256-GCM authenticated encryption, scrypt-derived keys, HttpOnly SameSite cookies, SQLite rate limits, and real audit trails.",
    command: "$ aki vault --cipher aes-256-gcm --verify",
    latency: "0.9 ms verify",
    badge: "AES-256-GCM Sealed",
    image: "/visuals/aki-vault-monolith.jpg",
    highlights: ["Tamper-evident session cookies", "SQLite-backed lockout protection", "Strict security response headers"],
    icon: Lock,
    href: "/workspace/security",
  },
  {
    id: "velocity",
    step: "04",
    title: "One-Click Spatial Velocity",
    summary:
      "Launch daily tools, start focus timers, inspect project Kanban milestones, and review calendar events from one cohesive dark-obsidian interface.",
    command: "$ aki launch --focus 25m --telemetry live",
    latency: "Instant Launch",
    badge: "Command OS Ready",
    image: "/visuals/aki-spatial-core.jpg",
    highlights: ["60 FPS Motion & Three.js depth", "Command palette (Ctrl+K) navigation", "Live workspace analytics"],
    icon: Zap,
    href: "/workspace",
  },
];

const FAQ_ITEMS = [
  {
    q: "Does AI Ka Istemaal require any OpenAI, Gemini, or paid external API key?",
    a: "No. AKI runs a built-in local intent, search, memory, and command routing engine directly inside your Node/Next.js + SQLite backend so the entire AI Studio works out of the box with zero third-party keys exposed or billed.",
  },
  {
    q: "Where are my saved apps, projects, courses, and vault items stored?",
    a: "All workspace modules, focus sessions, calendar events, and encrypted vault secrets live inside a local SQLite database configured in Write-Ahead Logging (WAL) mode, backed by parameterized queries, schema migrations, and downloadable JSON exports.",
  },
  {
    q: "How does the Vault keep credentials private?",
    a: "Vault payloads use authenticated AES-256-GCM encryption via Node's native Web/crypto primitives paired with salted scrypt password hashing, HttpOnly SameSite session cookies, and owner-scoped verification on every sensitive endpoint.",
  },
  {
    q: "Can I add or remove my own projects, games, and links cleanly?",
    a: "Yes. Every hub in /workspace (Apps, Websites, Projects, Games, Social, Courses, Tasks, Goals, Calendar) supports live creation, filtering, tagging, status toggles, soft-delete recovery, and search—updating the homepage Live Hub preview automatically.",
  },
  {
    q: "Why does AKI blend purple glassmorphism with warm champagne beige accents?",
    a: "The palette mirrors the official AKI crest—balancing deep obsidian (#090612) contrast and royal violet glow (#7C3AED / #A855F7) against calm, paper-warm champagne highlights (#E6D3B8) so extended daily sessions feel effortless on the eyes.",
  },
];

export function WorkflowChronicleSection() {
  const [activeStep, setActiveStep] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const current = CHRONICLE_STEPS[activeStep];
  const ActiveIcon = current.icon;

  return (
    <>
      {/* Act III: Interactive 4-Stage Execution Chronicle */}
      <section
        id="workflow-chronicle"
        className="relative overflow-hidden border-t border-[var(--border-subtle)] bg-[var(--bg-primary)] py-20 sm:py-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-1/3 h-96 w-96 rounded-full opacity-20 blur-3xl"
          style={{ background: "radial-gradient(circle, rgba(230,211,184,0.34), rgba(124,58,237,0.22), transparent 72%)" }}
        />

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-cyan)]">
              <Terminal className="h-3.5 w-3.5" /> System Architecture Flow
            </span>
            <h2 className="mt-2 font-heading text-3xl font-black tracking-[-0.04em] sm:text-5xl">
              From scattered tabs to synchronized command.
            </h2>
            <p className="mt-2.5 type-body">
              Step through the four layers that power AKI—from local WAL database capture to zero-key AI orchestration
              and AES-256 vault security.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Left Vertical Interactive Timeline */}
            <div className="relative space-y-4 lg:col-span-6">
              <div
                aria-hidden="true"
                className="absolute bottom-6 left-6 top-6 hidden w-px bg-gradient-to-b from-[#A855F7]/60 via-[#E6D3B8]/40 to-transparent sm:block"
              />
              {CHRONICLE_STEPS.map((item, idx) => {
                const active = idx === activeStep;
                const Icon = item.icon;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    initial={{ opacity: 0, x: -16 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.42, delay: idx * 0.06, ease: MOTION_EASE }}
                    className={`group relative flex w-full items-start gap-4 rounded-2xl border p-5 text-left transition-all duration-300 cursor-pointer ${
                      active
                        ? "border-[#A855F7]/60 bg-[var(--bg-elevated)] shadow-[0_18px_40px_-18px_rgba(168,85,247,0.55)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/65 hover:border-[var(--accent-primary)]/35 hover:bg-[var(--bg-surface)]"
                    }`}
                  >
                    <div
                      className={`relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-all duration-300 ${
                        active
                          ? "border-[#E6D3B8]/40 bg-gradient-to-br from-[#7C3AED] to-[#A855F7] text-[#FAF5EE] shadow-lg shadow-[#7C3AED]/40"
                          : "border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] group-hover:text-[var(--accent-primary)]"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tech text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent-cyan)]">
                          Stage {item.step} // {item.latency}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono-tech text-[9px] uppercase tracking-wider ${
                            active
                              ? "bg-[#A855F7]/25 text-[#E6D3B8]"
                              : "bg-[var(--bg-secondary)] text-[var(--text-muted)]"
                          }`}
                        >
                          {item.badge}
                        </span>
                      </div>
                      <h3 className="mt-1 font-heading text-lg font-extrabold text-[var(--text-primary)]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                        {item.summary}
                      </p>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {/* Right Sticky Holographic Telemetry Preview */}
            <div className="lg:sticky lg:top-28 lg:col-span-6">
              <div className="aki-glass-panel overflow-hidden rounded-[26px] p-5 sm:p-6">
                <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-white/10">
                  <AnimatePresence mode="wait">
                    <motion.img
                      key={current.id}
                      src={current.image}
                      alt={current.title}
                      referrerPolicy="no-referrer"
                      initial={{ opacity: 0, scale: 1.07 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.45, ease: MOTION_EASE }}
                      className="h-full w-full object-cover brightness-[0.82]"
                    />
                  </AnimatePresence>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090612] via-transparent to-[#090612]/30"
                  />
                  <div className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full border border-[#E6D3B8]/25 bg-[#090612]/80 px-3 py-1 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#E6D3B8] backdrop-blur-md">
                    <ActiveIcon className="h-3 w-3 text-[#C084FC]" />
                    STAGE {current.step} LIVE TRACE
                  </div>
                </div>

                {/* Live Terminal Execution Snippet */}
                <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[#07050E]/90 px-4 py-3 font-mono-tech text-xs text-[#E6D3B8]">
                  <div className="flex items-center justify-between text-[10px] text-[#938470]">
                    <span>aki-kernel@local</span>
                    <span className="inline-flex items-center gap-1 text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      {current.latency}
                    </span>
                  </div>
                  <div className="mt-1 truncate text-[#C084FC]">{current.command}</div>
                </div>

                {/* Key Capabilities */}
                <ul className="mt-4 space-y-2">
                  {current.highlights.map((hl) => (
                    <li
                      key={hl}
                      className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 px-3.5 py-2 text-xs font-medium text-[var(--text-primary)]"
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-r from-[#A855F7] to-[#E6D3B8]" />
                      {hl}
                    </li>
                  ))}
                </ul>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 font-mono-tech text-[11px] text-[var(--text-muted)]">
                    <Database className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    Local First • Replayable
                  </div>
                  <Link
                    href={current.href}
                    className="aki-liquid-btn inline-flex items-center gap-2 rounded-full border border-[#E6D3B8]/30 bg-gradient-to-r from-[#7C3AED] to-[#A855F7] px-4 py-2 font-heading text-xs font-bold text-[#FAF5EE]"
                  >
                    Open Stage Hub <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Act IV: Operator Manifesto & Animated FAQ Accordion */}
      <section
        id="command-faq"
        className="border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/35 py-20 sm:py-24"
      >
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 sm:px-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)]">
              <Sparkles className="h-3.5 w-3.5" /> Engineering Clarity
            </span>
            <h2 className="font-heading text-3xl font-black tracking-[-0.04em] sm:text-4xl">
              Built like a serious personal OS—not a generic template.
            </h2>
            <p className="type-body">
              Understand how AKI handles local intelligence, encrypted secrets, custom media, and performance under the hood.
            </p>
            <div className="aki-glass-panel mt-4 p-4">
              <div className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[var(--accent-cyan)]">
                OPERATOR GUARANTEE
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                Strict CSP headers, validated uploads, scrypt hashing, and SQLite write-ahead persistence run by default
                so your data stays fast and yours.
              </p>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-7">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className={`overflow-hidden rounded-2xl border transition-colors ${
                    isOpen
                      ? "border-[#A855F7]/50 bg-[var(--bg-elevated)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 hover:border-[var(--accent-primary)]/35"
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
                  >
                    <span className="font-heading text-sm font-extrabold text-[var(--text-primary)] sm:text-base">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[var(--accent-primary)] transition-transform duration-300 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: MOTION_EASE }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-[var(--border-subtle)] px-5 pb-4 pt-3 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                          {item.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
