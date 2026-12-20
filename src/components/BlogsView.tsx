"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { AkiLogo } from "./AkiLogo";
import type { BlogPostItem } from "@/lib/db";
import { MOTION_EASE } from "@/lib/motion";

const GRID_COLUMNS = 20;
const GRID_ROWS = 3;
const TOTAL_GRID_CARDS = GRID_COLUMNS * GRID_ROWS; // 20 columns × 3 rows = 60 cards

export function BlogsView({ initialBlogs }: { initialBlogs: BlogPostItem[] }) {
  const [blogs, setBlogs] = useState<BlogPostItem[]>(initialBlogs);
  const [activeBlog, setActiveBlog] = useState<BlogPostItem | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const [dragging, setDragging] = useState(false);

  const openBlog = async (blog: BlogPostItem) => {
    setActiveBlog(blog);
    try {
      const res = await fetch(`/api/blogs/${encodeURIComponent(blog.id)}/view`, { method: "POST" });
      if (res.ok) {
        const data = (await res.json()) as { views?: number };
        if (typeof data.views === "number") {
          setBlogs((prev) => prev.map((b) => (b.id === blog.id ? { ...b, views: data.views! } : b)));
          setActiveBlog((prev) => (prev && prev.id === blog.id ? { ...prev, views: data.views! } : prev));
        }
      }
    } catch {
      // keep UI smooth even if view ping fails
    }
  };

  const sortedBlogs = useMemo(() => {
    return [...blogs].sort(
      (a, b) => (Date.parse(b.createdAt || "") || 0) - (Date.parse(a.createdAt || "") || 0)
    );
  }, [blogs]);

  const gridSlots = useMemo(() => {
    return Array.from({ length: TOTAL_GRID_CARDS }, (_, index) => ({
      index,
      slotLabel: String(index + 1).padStart(2, "0"),
      blog: sortedBlogs[index] ?? null,
    }));
  }, [sortedBlogs]);

  const scrollGrid = (dir: -1 | 1) => {
    scrollerRef.current?.scrollBy({ left: dir * 640, behavior: "smooth" });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    if (!el || e.pointerType === "touch") return;
    dragState.current = { active: true, startX: e.clientX, scrollLeft: el.scrollLeft, moved: false };
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active || !scrollerRef.current) return;
    const dx = e.clientX - dragState.current.startX;
    if (Math.abs(dx) > 5) dragState.current.moved = true;
    scrollerRef.current.scrollLeft = dragState.current.scrollLeft - dx * 1.15;
  };

  const endDrag = () => {
    dragState.current.active = false;
    setDragging(false);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Liquid Morphing Ambient Glow */}
      <div
        aria-hidden="true"
        className="aki-liquid-orb pointer-events-none fixed -left-24 top-10 h-96 w-96 blur-3xl opacity-35"
        style={{ background: "radial-gradient(circle, rgba(168,85,247,0.45), transparent 72%)" }}
      />
      <div
        aria-hidden="true"
        className="aki-liquid-orb-delayed pointer-events-none fixed -right-24 bottom-10 h-[28rem] w-[28rem] blur-3xl opacity-30"
        style={{ background: "radial-gradient(circle, rgba(230,211,184,0.28), rgba(124,58,237,0.16), transparent 72%)" }}
      />

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-8">
          <Link href="/" className="focus:outline-none">
            <AkiLogo variant="primary" size={34} showTagline={false} />
          </Link>
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Home
            </Link>
            <Link
              href="/workspace"
              className="aki-liquid-btn rounded-full bg-gradient-to-r from-[#7C3AED] to-[#A855F7] px-4 py-1.5 text-xs font-semibold text-[#FAF5EE]"
            >
              Workspace
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="relative z-10 py-14">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 sm:flex-row sm:items-end sm:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)]">
              <BookOpen className="h-3.5 w-3.5" /> AKI Daily Journal • 20 × 3 Grid
            </span>
            <h1 className="mt-2 font-heading text-4xl font-black tracking-[-0.04em] sm:text-5xl">
              All Daily Blogs
            </h1>
            <p className="mt-2.5 type-body">
              Explore all stories across a 20-column × 3-row interactive journal grid. Drag sideways or use the arrows.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-end">
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#E6D3B8]">
              {blogs.length} Published • 20 Cols × 3 Rows
            </span>
            <button
              type="button"
              onClick={() => scrollGrid(-1)}
              aria-label="Scroll blogs left"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/55 hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollGrid(1)}
              aria-label="Scroll blogs right"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/55 hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 20 Columns × 3 Rows Interactive Grid Wall */}
        <div className="relative mt-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-20 w-8 bg-gradient-to-r from-[var(--bg-primary)] to-transparent sm:w-14"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-20 w-8 bg-gradient-to-l from-[var(--bg-primary)] to-transparent sm:w-14"
          />

          <div
            ref={scrollerRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerLeave={endDrag}
            onClickCapture={(e) => {
              if (dragState.current.moved) {
                e.preventDefault();
                e.stopPropagation();
                dragState.current.moved = false;
              }
            }}
            className={`snap-x snap-mandatory overflow-x-auto overflow-y-hidden px-4 pb-6 sm:px-10 ${
              dragging ? "select-none cursor-grabbing" : "cursor-grab"
            }`}
            style={{ scrollbarWidth: "thin", WebkitOverflowScrolling: "touch" }}
          >
            {/* Exact 20 columns × 3 rows grid */}
            <div className="grid w-max grid-flow-col grid-rows-3 grid-cols-[repeat(20,250px)] gap-3.5 sm:grid-cols-[repeat(20,300px)] sm:gap-4">
              {gridSlots.map(({ index, slotLabel, blog }) => {
                if (blog) {
                  return (
                    <article
                      key={blog.id}
                      onClick={() => void openBlog(blog)}
                      className="aki-glass-panel aki-liquid-card group flex h-[220px] cursor-pointer flex-col justify-between overflow-hidden rounded-[22px] p-4 transition-all duration-300 hover:-translate-y-1 hover:border-[#A855F7]/65"
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[var(--bg-secondary)]">
                          {blog.imageUrl ? (
                            <img
                              src={blog.imageUrl}
                              alt={blog.title}
                              draggable={false}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#2B1554] via-[#150D29] to-[#090612]">
                              <BookOpen className="h-5 w-5 text-[#C084FC]/60" />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="font-mono-tech text-[9px] font-bold uppercase tracking-widest text-[#E6D3B8]">
                              {index === 0 ? "LATEST • #01" : `BLOG #${slotLabel}`}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2 py-0.5 font-mono-tech text-[9px] text-[#E6D3B8]">
                              <Eye className="h-2.5 w-2.5 text-[#C084FC]" /> {blog.views}
                            </span>
                          </div>

                          <h2 className="mt-1 line-clamp-2 font-heading text-sm font-black leading-snug text-[var(--text-primary)] group-hover:text-[#E6D3B8] transition-colors">
                            {blog.title}
                          </h2>
                        </div>
                      </div>

                      <p className="line-clamp-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {blog.description}
                      </p>

                      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 font-mono-tech text-[10px] text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1 truncate text-[#E6D3B8]">
                          <User className="h-3 w-3 text-[#C084FC]" /> {blog.postedBy}
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-heading font-bold text-[var(--accent-primary)]">
                          Read <ArrowUpRight className="h-3 w-3" />
                        </span>
                      </div>
                    </article>
                  );
                }

                return (
                  <div
                    key={`all-blog-slot-${slotLabel}`}
                    className="flex h-[220px] flex-col justify-between rounded-[22px] border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)]/45 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--text-muted)]">
                        <Sparkles className="h-3 w-3 text-[#A855F7]/65" />
                        SLOT #{slotLabel}
                      </span>
                      <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/70 px-2 py-0.5 font-mono-tech text-[9px] uppercase text-[var(--text-muted)]">
                        OPEN
                      </span>
                    </div>

                    <div>
                      <div className="font-heading text-sm font-extrabold text-[var(--text-primary)]/75">
                        Daily Blog #{slotLabel}
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-muted)]">
                        Ready for your next published article from the AKI admin studio.
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-[var(--border-subtle)]/60 pt-2.5 font-mono-tech text-[10px] text-[var(--text-muted)]">
                      <span>AI Ka Istemaal</span>
                      <span>20×3 Grid</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* Full Blog Reader Modal */}
      <AnimatePresence>
        {activeBlog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveBlog(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.97 }}
              transition={{ duration: 0.24, ease: MOTION_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="aki-glass-panel max-h-[86vh] w-full max-w-2xl overflow-y-auto rounded-[26px] p-6 sm:p-7"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px] text-[#E6D3B8]">
                    <span>Posted by {activeBlog.postedBy}</span>
                    <span>•</span>
                    <span>{new Date(activeBlog.createdAt).toLocaleDateString()}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 text-emerald-400">
                      <Eye className="h-3 w-3" /> {activeBlog.views} views
                    </span>
                  </div>
                  <h2 className="mt-2 font-heading text-2xl font-black text-[var(--text-primary)]">
                    {activeBlog.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveBlog(null)}
                  aria-label="Close blog reader"
                  className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {activeBlog.imageUrl && (
                <div className="mt-5 overflow-hidden rounded-2xl border border-white/10">
                  <img
                    src={activeBlog.imageUrl}
                    alt={activeBlog.title}
                    referrerPolicy="no-referrer"
                    className="max-h-72 w-full object-cover"
                  />
                </div>
              )}

              <div className="mt-5 whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-secondary)]">
                {activeBlog.description}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
