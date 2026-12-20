"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ArrowUpRight, BookOpen, Calendar, ChevronLeft, ChevronRight, Eye, Sparkles, User } from "lucide-react";
import type { BlogPostItem } from "@/lib/db";
import { MOTION_EASE } from "@/lib/motion";

interface LatestBlogsSectionProps {
  blogs: BlogPostItem[];
}

const DECK_SIZE = 10;
const AUTO_SWITCH_MS = 10_000;

const slideVariants = {
  enter: (dir: number) => ({
    x: dir >= 0 ? "115%" : "-115%",
    opacity: 0,
    scale: 0.96,
  }),
  center: {
    x: "0%",
    opacity: 1,
    scale: 1,
  },
  exit: (dir: number) => ({
    x: dir >= 0 ? "-115%" : "115%",
    opacity: 0,
    scale: 0.96,
  }),
};

/**
 * Main-page Daily Blogs showcase:
 * - Centered single-column spotlight cycling through 10 cards every 10 seconds.
 * - First card starts centered, slides out to the left off-screen, and the next enters from the right.
 * - Left & Right buttons on both sides bring back the previous card or advance to the next card.
 */
export function LatestBlogsSection({ blogs }: LatestBlogsSectionProps) {
  const [[activeIndex, direction], setSlide] = useState<[number, number]>([0, 1]);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const sortedBlogs = useMemo(() => {
    return [...blogs].sort(
      (a, b) => (Date.parse(b.createdAt || "") || 0) - (Date.parse(a.createdAt || "") || 0)
    );
  }, [blogs]);

  const deck = useMemo(() => {
    return Array.from({ length: DECK_SIZE }, (_, idx) => ({
      index: idx,
      slotLabel: String(idx + 1).padStart(2, "0"),
      blog: sortedBlogs[idx] ?? null,
    }));
  }, [sortedBlogs]);

  const paginate = (step: -1 | 1) => {
    setSlide(([prev]) => [(prev + step + DECK_SIZE) % DECK_SIZE, step]);
  };

  const jumpTo = (targetIdx: number) => {
    setSlide(([prev]) => [targetIdx, targetIdx >= prev ? 1 : -1]);
  };

  useEffect(() => {
    if (paused) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setSlide(([prev]) => [(prev + 1) % DECK_SIZE, 1]);
    }, AUTO_SWITCH_MS);
    return () => window.clearInterval(id);
  }, [paused]);

  const current = deck[activeIndex % DECK_SIZE];

  return (
    <section
      id="latest-blogs"
      className="relative overflow-hidden border-t border-[var(--border-subtle)] bg-[var(--bg-secondary)]/35 py-18 sm:py-22 scroll-mt-24"
    >
      {/* Subtle Ambient Glow */}
      <div
        aria-hidden="true"
        className="aki-liquid-orb pointer-events-none absolute left-1/2 top-1/3 h-80 w-80 -translate-x-1/2 blur-3xl opacity-25"
        style={{ background: "radial-gradient(circle, rgba(168,85,247,0.42), rgba(230,211,184,0.16), transparent 72%)" }}
      />

      <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-8">
        {/* Centered Section Header */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)]">
            <BookOpen className="h-3.5 w-3.5" /> Daily Blogs
          </span>
          <h2 className="mt-2 font-heading text-3xl font-black tracking-[-0.04em] sm:text-5xl">
            Fresh stories, notes &amp; updates.
          </h2>
          <p className="mt-2 type-body">
            Centered single-card showcase switching automatically every 10 seconds—use the side arrows anytime.
          </p>
          <div className="mt-5 flex justify-center">
            <Link
              href="/blogs"
              className="aki-liquid-btn inline-flex items-center gap-2 rounded-full border border-[#E6D3B8]/35 bg-gradient-to-r from-[#7C3AED] via-[#9333EA] to-[#A855F7] px-5 py-2.5 font-heading text-xs font-bold text-[#FAF5EE] shadow-lg shadow-[#7C3AED]/30 transition-transform hover:scale-[1.03]"
            >
              Explore All Blogs <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Centered Single-Column Card Stage with Left & Right Side Navigation Buttons */}
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
            const diff = endX - touchStartX.current;
            touchStartX.current = null;
            if (diff > 45) paginate(-1);
            else if (diff < -45) paginate(1);
          }}
          className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-5"
        >
          {/* Left Side Button (Desktop/Tablet flanking) */}
          <button
            type="button"
            onClick={() => paginate(-1)}
            aria-label="Bring previous blog card back"
            className="aki-liquid-btn hidden h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#E6D3B8]/30 bg-[var(--bg-surface)]/90 text-[var(--text-primary)] shadow-lg shadow-[#7C3AED]/20 backdrop-blur-md transition-all duration-200 hover:scale-110 hover:border-[#A855F7] hover:bg-[#7C3AED]/25 cursor-pointer sm:flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          {/* Centered Sliding Viewport */}
          <div className="aki-glass-panel aki-liquid-card relative w-full max-w-3xl overflow-hidden rounded-[26px] p-5 sm:p-7">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A855F7]/40 bg-[#7C3AED]/20 px-3 py-1 font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#E6D3B8]">
                BLOG {current.slotLabel} / {DECK_SIZE}
              </span>
              <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                {paused ? "Paused on hover" : "Next in 10s"}
              </span>
            </div>

            {/* Overflow-hidden slide track: card starts center, exits left, next enters from right */}
            <div className="relative mt-5 overflow-hidden">
              <AnimatePresence mode="wait" initial={false} custom={direction}>
                <motion.div
                  key={`blog-slide-${current.index}`}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.52, ease: MOTION_EASE }}
                >
                  {current.blog ? (
                    <Link
                      href="/blogs"
                      className="group flex flex-col gap-5 rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/75 p-5 transition-colors duration-300 hover:border-[#A855F7]/60 sm:flex-row sm:items-center sm:p-6"
                    >
                      <div className="relative h-44 w-full shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#7C3AED]/30 via-[#151026] to-[#E6D3B8]/20 sm:h-40 sm:w-56">
                        {current.blog.imageUrl ? (
                          <img
                            src={current.blog.imageUrl}
                            alt={current.blog.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <BookOpen className="h-10 w-10 text-[#C084FC]/55" />
                          </div>
                        )}
                        <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#090612]/75 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-[#E6D3B8] backdrop-blur-md">
                          <Eye className="h-3 w-3 text-[#C084FC]" /> {current.blog.views}
                        </span>
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col justify-between text-left">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[10px] text-[#E6D3B8]">
                            <span className="inline-flex items-center gap-1">
                              <User className="h-3 w-3 text-[#C084FC]" /> {current.blog.postedBy}
                            </span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                              <Calendar className="h-3 w-3" />
                              {new Date(current.blog.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <h3 className="mt-2 font-heading text-xl font-black tracking-[-0.025em] text-[var(--text-primary)] group-hover:text-[#E6D3B8] transition-colors sm:text-2xl">
                            {current.blog.title}
                          </h3>
                          <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                            {current.blog.description}
                          </p>
                        </div>

                        <div className="mt-4 inline-flex items-center gap-1.5 font-heading text-xs font-bold text-[var(--accent-primary)] group-hover:text-[#E6D3B8] transition-colors">
                          Read Full Story <ArrowUpRight className="h-3.5 w-3.5" />
                        </div>
                      </div>
                    </Link>
                  ) : (
                    <Link
                      href="/blogs"
                      className="group flex min-h-[192px] flex-col items-center justify-center rounded-[22px] border border-dashed border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 p-6 text-center transition-colors duration-300 hover:border-[#A855F7]/55 hover:bg-[var(--bg-secondary)]/80"
                    >
                      <span className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] font-bold uppercase tracking-[0.2em] text-[#E6D3B8]">
                        <Sparkles className="h-3.5 w-3.5 text-[#C084FC]" />
                        DAILY BLOG #{current.slotLabel}
                      </span>
                      <h3 className="mt-2 font-heading text-xl font-black tracking-[-0.025em] text-[var(--text-primary)] sm:text-2xl">
                        Upcoming AKI Daily Dispatch #{current.slotLabel}
                      </h3>
                      <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                        Fresh AI builds, tutorials, and engineering notes published via the AKI backend will appear here
                        automatically.
                      </p>
                      <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-2 font-heading text-xs font-bold text-[var(--text-primary)] group-hover:border-[#A855F7]/60">
                        Open All Blogs <ArrowUpRight className="h-3.5 w-3.5 text-[#C084FC]" />
                      </span>
                    </Link>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* 10-Second Live Progress Bar */}
            <div className="mt-5 h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
              {!paused && (
                <motion.div
                  key={`progress-${activeIndex}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: AUTO_SWITCH_MS / 1000, ease: "linear" }}
                  style={{ transformOrigin: "0% 50%" }}
                  className="h-full w-full bg-gradient-to-r from-[#7C3AED] via-[#C084FC] to-[#E6D3B8]"
                />
              )}
            </div>

            {/* 10-Card Direct Selector Pills */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
              {deck.map((item) => {
                const active = item.index === activeIndex;
                return (
                  <button
                    key={item.slotLabel}
                    type="button"
                    onClick={() => jumpTo(item.index)}
                    aria-label={`Show blog card ${item.slotLabel}`}
                    className={`rounded-full px-2.5 py-1 font-mono-tech text-[10px] font-bold transition-all cursor-pointer ${
                      active
                        ? "bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-[#FAF5EE] shadow-md shadow-[#7C3AED]/35"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 text-[var(--text-muted)] hover:border-[#A855F7]/45 hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {item.slotLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Side Button (Desktop/Tablet flanking) */}
          <button
            type="button"
            onClick={() => paginate(1)}
            aria-label="Slide to next blog card"
            className="aki-liquid-btn hidden h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#E6D3B8]/30 bg-[var(--bg-surface)]/90 text-[var(--text-primary)] shadow-lg shadow-[#7C3AED]/20 backdrop-blur-md transition-all duration-200 hover:scale-110 hover:border-[#A855F7] hover:bg-[#7C3AED]/25 cursor-pointer sm:flex"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Mobile Thumb-Friendly Left/Right Controls */}
          <div className="flex w-full items-center justify-center gap-4 sm:hidden">
            <button
              type="button"
              onClick={() => paginate(-1)}
              aria-label="Bring previous blog card back"
              className="aki-liquid-btn inline-flex h-11 flex-1 max-w-[140px] items-center justify-center gap-1.5 rounded-full border border-[#E6D3B8]/30 bg-[var(--bg-surface)]/90 font-heading text-xs font-bold text-[var(--text-primary)]"
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </button>
            <button
              type="button"
              onClick={() => paginate(1)}
              aria-label="Slide to next blog card"
              className="aki-liquid-btn inline-flex h-11 flex-1 max-w-[140px] items-center justify-center gap-1.5 rounded-full border border-[#E6D3B8]/30 bg-[var(--bg-surface)]/90 font-heading text-xs font-bold text-[var(--text-primary)]"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
