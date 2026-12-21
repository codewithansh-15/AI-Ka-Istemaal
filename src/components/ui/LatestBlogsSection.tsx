"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Sparkles,
  User,
} from "lucide-react";
import type { BlogPostItem } from "@/lib/db";
import { MOTION_EASE } from "@/lib/motion";

interface LatestBlogsSectionProps {
  blogs: BlogPostItem[];
}

const MAX_FEATURED = 10;
const AUTO_SWITCH_MS = 10_000;

function estimateReadMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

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
 * - Centered single-column spotlight cycling through up to 10 newest published blogs every 10 seconds.
 * - Active card starts centered, slides out to the left, and the next enters from the right.
 * - Left & Right buttons on both sides bring back the previous card or advance to the next card.
 * - Clicking any blog opens that exact post on /blogs?post=<id>.
 */
export function LatestBlogsSection({ blogs }: LatestBlogsSectionProps) {
  const [[activeIndex, direction], setSlide] = useState<[number, number]>([0, 1]);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const featuredBlogs = useMemo(() => {
    return [...blogs]
      .sort((a, b) => (Date.parse(b.createdAt || "") || 0) - (Date.parse(a.createdAt || "") || 0))
      .slice(0, MAX_FEATURED);
  }, [blogs]);

  const count = featuredBlogs.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;
  const activeBlog = count > 0 ? featuredBlogs[safeIndex] : null;

  const paginate = (step: -1 | 1) => {
    if (count <= 1) return;
    setSlide(([prev]) => [(prev + step + count) % count, step]);
  };

  const jumpTo = (targetIdx: number) => {
    if (count <= 1) return;
    setSlide(([prev]) => [targetIdx, targetIdx >= prev ? 1 : -1]);
  };

  useEffect(() => {
    if (count <= 1 || paused) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setSlide(([prev]) => [(prev + 1) % count, 1]);
    }, AUTO_SWITCH_MS);
    return () => window.clearInterval(id);
  }, [count, paused]);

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
            {count > 1
              ? `Centered spotlight cycling through ${count} latest posts every 10 seconds—use the side arrows anytime.`
              : "Curated daily articles, AI notes, and engineering stories published straight from AKI."}
          </p>
          <div className="mt-5 flex justify-center">
            <Link
              href="/blogs"
              className="aki-liquid-btn inline-flex items-center gap-2 rounded-full border border-[#E6D3B8]/35 bg-gradient-to-r from-[#7C3AED] via-[#9333EA] to-[#A855F7] px-5 py-2.5 font-heading text-xs font-bold text-[#FAF5EE] shadow-lg shadow-[#7C3AED]/30 transition-transform hover:scale-[1.03]"
            >
              Explore All Blogs {blogs.length > 0 ? `(${blogs.length})` : ""} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Centered Single-Column Card Stage */}
        {!activeBlog ? (
          <div className="aki-glass-panel aki-liquid-card mx-auto mt-10 flex max-w-2xl flex-col items-center justify-center rounded-[26px] border border-dashed border-[var(--border-subtle)] px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#A855F7]/35 bg-[#7C3AED]/18 text-[#C084FC]">
              <Sparkles className="h-5 w-5" />
            </div>
            <h3 className="mt-3.5 font-heading text-xl font-black text-[var(--text-primary)]">
              Daily Blogs Journal is Ready
            </h3>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              Your newest blog posts published from the AKI Admin Studio will appear right here automatically.
            </p>
            <Link
              href="/blogs"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-2 font-heading text-xs font-bold text-[var(--text-primary)] hover:border-[#A855F7]/60"
            >
              Visit Blogs Page <ArrowUpRight className="h-3.5 w-3.5 text-[#C084FC]" />
            </Link>
          </div>
        ) : (
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null || count <= 1) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
              const diff = endX - touchStartX.current;
              touchStartX.current = null;
              if (diff > 45) paginate(-1);
              else if (diff < -45) paginate(1);
            }}
            className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-5"
          >
            {/* Left Side Button (Desktop/Tablet flanking) */}
            {count > 1 && (
              <button
                type="button"
                onClick={() => paginate(-1)}
                aria-label="Bring previous blog card back"
                className="aki-liquid-btn hidden h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#E6D3B8]/30 bg-[var(--bg-surface)]/90 text-[var(--text-primary)] shadow-lg shadow-[#7C3AED]/20 backdrop-blur-md transition-all duration-200 hover:scale-110 hover:border-[#A855F7] hover:bg-[#7C3AED]/25 cursor-pointer sm:flex"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            {/* Centered Sliding Viewport */}
            <div className="aki-glass-panel aki-liquid-card relative w-full max-w-3xl overflow-hidden rounded-[26px] p-5 sm:p-7">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A855F7]/40 bg-[#7C3AED]/20 px-3 py-1 font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#E6D3B8]">
                  {safeIndex === 0 ? "LATEST POST" : `BLOG ${String(safeIndex + 1).padStart(2, "0")}`} /{" "}
                  {String(count).padStart(2, "0")}
                </span>
                <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  {count <= 1 ? "Featured Article" : paused ? "Paused on hover" : "Next in 10s"}
                </span>
              </div>

              {/* Overflow-hidden slide track: card starts center, exits left, next enters from right */}
              <div className="relative mt-5 overflow-hidden">
                <AnimatePresence mode="wait" initial={false} custom={direction}>
                  <motion.div
                    key={activeBlog.id}
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.52, ease: MOTION_EASE }}
                  >
                    <Link
                      href={`/blogs?post=${encodeURIComponent(activeBlog.id)}`}
                      className="group flex flex-col gap-5 rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/75 p-5 transition-colors duration-300 hover:border-[#A855F7]/65 sm:flex-row sm:items-center sm:p-6"
                    >
                      <div className="relative h-48 w-full shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#7C3AED]/30 via-[#151026] to-[#E6D3B8]/20 sm:h-44 sm:w-60">
                        {activeBlog.imageUrl ? (
                          <img
                            src={activeBlog.imageUrl}
                            alt={activeBlog.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <BookOpen className="h-10 w-10 text-[#C084FC]/55" />
                          </div>
                        )}
                        <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#090612]/80 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-[#E6D3B8] backdrop-blur-md">
                          <Eye className="h-3 w-3 text-[#C084FC]" /> {activeBlog.views}
                        </span>
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col justify-between text-left">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[10px] text-[#E6D3B8]">
                            <span className="inline-flex items-center gap-1">
                              <User className="h-3 w-3 text-[#C084FC]" /> {activeBlog.postedBy}
                            </span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                              <Calendar className="h-3 w-3" />
                              {new Date(activeBlog.createdAt).toLocaleDateString()}
                            </span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                              <Clock className="h-3 w-3" /> {estimateReadMinutes(activeBlog.description)} min read
                            </span>
                          </div>
                          <h3 className="mt-2.5 font-heading text-xl font-black leading-snug tracking-[-0.025em] text-[var(--text-primary)] group-hover:text-[#E6D3B8] transition-colors sm:text-2xl">
                            {activeBlog.title}
                          </h3>
                          <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                            {activeBlog.description}
                          </p>
                        </div>

                        <div className="mt-4 inline-flex items-center gap-1.5 font-heading text-xs font-bold text-[var(--accent-primary)] group-hover:text-[#E6D3B8] transition-colors">
                          Read Full Story <ArrowUpRight className="h-3.5 w-3.5" />
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* 10-Second Live Progress Bar (only when 2+ blogs exist) */}
              {count > 1 && (
                <>
                  <div className="mt-5 h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    {!paused && (
                      <motion.div
                        key={`progress-${safeIndex}`}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: AUTO_SWITCH_MS / 1000, ease: "linear" }}
                        style={{ transformOrigin: "0% 50%" }}
                        className="h-full w-full bg-gradient-to-r from-[#7C3AED] via-[#C084FC] to-[#E6D3B8]"
                      />
                    )}
                  </div>

                  {/* Direct Selector Pills */}
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
                    {featuredBlogs.map((item, idx) => {
                      const active = idx === safeIndex;
                      const label = String(idx + 1).padStart(2, "0");
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => jumpTo(idx)}
                          aria-label={`Show blog ${label}: ${item.title}`}
                          className={`rounded-full px-2.5 py-1 font-mono-tech text-[10px] font-bold transition-all cursor-pointer ${
                            active
                              ? "bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-[#FAF5EE] shadow-md shadow-[#7C3AED]/35"
                              : "border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 text-[var(--text-muted)] hover:border-[#A855F7]/45 hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Right Side Button (Desktop/Tablet flanking) */}
            {count > 1 && (
              <button
                type="button"
                onClick={() => paginate(1)}
                aria-label="Slide to next blog card"
                className="aki-liquid-btn hidden h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#E6D3B8]/30 bg-[var(--bg-surface)]/90 text-[var(--text-primary)] shadow-lg shadow-[#7C3AED]/20 backdrop-blur-md transition-all duration-200 hover:scale-110 hover:border-[#A855F7] hover:bg-[#7C3AED]/25 cursor-pointer sm:flex"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}

            {/* Mobile Thumb-Friendly Left/Right Controls */}
            {count > 1 && (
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
            )}
          </div>
        )}
      </div>
    </section>
  );
}
