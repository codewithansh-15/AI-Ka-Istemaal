"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  LayoutGrid,
  Rows3,
  Search,
  Share2,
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

function estimateReadMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

export function BlogsView({ initialBlogs }: { initialBlogs: BlogPostItem[] }) {
  const [blogs, setBlogs] = useState<BlogPostItem[]>(initialBlogs);
  const [activeBlog, setActiveBlog] = useState<BlogPostItem | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid20x3" | "editorial">("grid20x3");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const [dragging, setDragging] = useState(false);

  // Sync automatically when server data refreshes via aki_live_sync
  useEffect(() => {
    setBlogs(initialBlogs);
  }, [initialBlogs]);

  const openBlog = useCallback(async (blog: BlogPostItem) => {
    setActiveBlog(blog);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("post", blog.id);
      window.history.replaceState(null, "", url.toString());
    }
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
  }, []);

  const closeBlog = useCallback(() => {
    setActiveBlog(null);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.delete("post");
      window.history.replaceState(null, "", url.toString());
    }
  }, []);

  // Auto-open deep-linked ?post=<id> on page load (e.g. clicked from homepage)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const postId = new URLSearchParams(window.location.search).get("post");
    if (!postId) return;
    const target = initialBlogs.find((b) => b.id === postId);
    if (target) {
      void openBlog(target);
    }
  }, [initialBlogs, openBlog]);

  // Close modal with Escape key
  useEffect(() => {
    if (!activeBlog) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeBlog();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeBlog, closeBlog]);

  const sortedBlogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...blogs]
      .sort((a, b) => (Date.parse(b.createdAt || "") || 0) - (Date.parse(a.createdAt || "") || 0))
      .filter((b) => {
        if (!q) return true;
        return (
          b.title.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q) ||
          b.postedBy.toLowerCase().includes(q)
        );
      });
  }, [blogs, searchQuery]);

  const gridSlots = useMemo(() => {
    return Array.from({ length: TOTAL_GRID_CARDS }, (_, index) => ({
      index,
      slotLabel: String(index + 1).padStart(2, "0"),
      blog: sortedBlogs[index] ?? null,
    }));
  }, [sortedBlogs]);

  const activeIdx = activeBlog ? sortedBlogs.findIndex((b) => b.id === activeBlog.id) : -1;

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

  const handleShareLink = async (blog: BlogPostItem) => {
    if (typeof window === "undefined") return;
    const shareUrl = `${window.location.origin}/blogs?post=${encodeURIComponent(blog.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(blog.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === blog.id ? null : prev)), 2000);
    } catch {
      // ignore clipboard errors
    }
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
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/85 backdrop-blur-xl">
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

      <main id="main-content" className="relative z-10 py-12 sm:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-8">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)]">
                <BookOpen className="h-3.5 w-3.5" /> AKI Daily Journal • 20 × 3 Grid
              </span>
              <h1 className="mt-2 font-heading text-4xl font-black tracking-[-0.04em] sm:text-5xl">
                All Daily Blogs
              </h1>
              <p className="mt-2.5 type-body">
                Read published articles, AI notes, and daily stories across our interactive 20-column × 3-row journal grid.
              </p>
            </div>

            {/* Search + Layout Toggle + Grid Arrows */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[200px] flex-1 sm:w-56 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search blogs..."
                  aria-label="Search blogs"
                  className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-9 pr-3.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent-primary)]"
                />
              </div>

              <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("grid20x3")}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-mono-tech text-[10px] font-bold transition-colors cursor-pointer ${
                    viewMode === "grid20x3"
                      ? "bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-[#FAF5EE]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <LayoutGrid className="h-3 w-3" /> 20×3 Grid
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("editorial")}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-mono-tech text-[10px] font-bold transition-colors cursor-pointer ${
                    viewMode === "editorial"
                      ? "bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-[#FAF5EE]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Rows3 className="h-3 w-3" /> Cards
                </button>
              </div>

              {viewMode === "grid20x3" && (
                <div className="flex items-center gap-1.5">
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
              )}
            </div>
          </div>
        </div>

        {/* View Mode 1: 20 Columns × 3 Rows Interactive Grid Wall */}
        {viewMode === "grid20x3" ? (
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
              <div className="grid w-max grid-flow-col grid-rows-3 grid-cols-[repeat(20,265px)] gap-4 sm:grid-cols-[repeat(20,310px)]">
                {gridSlots.map(({ index, slotLabel, blog }) => {
                  if (blog) {
                    return (
                      <article
                        key={blog.id}
                        onClick={() => void openBlog(blog)}
                        className="snap-start aki-glass-panel aki-liquid-card group flex h-[285px] cursor-pointer flex-col overflow-hidden rounded-[22px] border border-[var(--border-default)] transition-all duration-300 hover:-translate-y-1 hover:border-[#A855F7]/70 hover:shadow-[0_18px_40px_-16px_rgba(168,85,247,0.45)]"
                      >
                        <div className="relative h-32 w-full shrink-0 overflow-hidden bg-[var(--bg-secondary)]">
                          {blog.imageUrl ? (
                            <img
                              src={blog.imageUrl}
                              alt={blog.title}
                              draggable={false}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#2B1554] via-[#150D29] to-[#090612]">
                              <BookOpen className="h-7 w-7 text-[#C084FC]/60" />
                            </div>
                          )}
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090612]/80 via-transparent to-transparent" />
                          <span className="absolute left-3 top-2.5 rounded-full border border-[#E6D3B8]/35 bg-[#090612]/75 px-2 py-0.5 font-mono-tech text-[9px] font-bold uppercase tracking-widest text-[#E6D3B8] backdrop-blur-md">
                            {index === 0 ? "LATEST" : `#${slotLabel}`}
                          </span>
                          <span className="absolute right-3 top-2.5 inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#090612]/75 px-2 py-0.5 font-mono-tech text-[9px] font-semibold text-[#FAF5EE] backdrop-blur-md">
                            <Eye className="h-2.5 w-2.5 text-[#C084FC]" /> {blog.views}
                          </span>
                        </div>

                        <div className="flex flex-1 flex-col justify-between p-4">
                          <div>
                            <h2 className="line-clamp-2 font-heading text-sm font-black leading-snug text-[var(--text-primary)] group-hover:text-[#E6D3B8] transition-colors">
                              {blog.title}
                            </h2>
                            <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                              {blog.description}
                            </p>
                          </div>

                          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 font-mono-tech text-[10px] text-[var(--text-muted)]">
                            <span className="inline-flex items-center gap-1 truncate text-[#E6D3B8]">
                              <User className="h-2.5 w-2.5 text-[#C084FC]" /> {blog.postedBy}
                            </span>
                            <span className="inline-flex items-center gap-0.5 font-heading font-bold text-[var(--accent-primary)]">
                              Read <ArrowUpRight className="h-3 w-3" />
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  }

                  // Subtle minimalist empty slot so real published blogs take full visual focus
                  return (
                    <div
                      key={`all-blog-slot-${slotLabel}`}
                      className="snap-start flex h-[285px] flex-col items-center justify-center rounded-[22px] border border-dashed border-[var(--border-subtle)]/55 bg-[var(--bg-surface)]/25 p-5 text-center opacity-60"
                    >
                      <Sparkles className="h-4 w-4 text-[#A855F7]/45" />
                      <span className="mt-2 font-mono-tech text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--text-muted)]">
                        SLOT #{slotLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* View Mode 2: Clean Editorial Responsive Grid (only real published blogs) */
          <div className="mx-auto mt-10 max-w-6xl px-4 sm:px-8">
            {sortedBlogs.length === 0 ? (
              <div className="aki-glass-panel flex flex-col items-center justify-center rounded-[26px] border border-dashed border-[var(--border-subtle)] px-6 py-16 text-center">
                <Sparkles className="h-7 w-7 text-[var(--accent-primary)]" />
                <h2 className="mt-3 font-heading text-lg font-extrabold text-[var(--text-primary)]">
                  {searchQuery ? "No matching blogs found" : "No daily blogs published yet"}
                </h2>
                <p className="mt-1 max-w-md text-xs text-[var(--text-secondary)]">
                  {searchQuery
                    ? "Try a different search keyword."
                    : "Publish your first story from the AKI Admin Studio and it will appear here immediately."}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {sortedBlogs.map((blog, idx) => (
                  <motion.article
                    key={blog.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.25), ease: MOTION_EASE }}
                    onClick={() => void openBlog(blog)}
                    className="aki-glass-panel aki-liquid-card group flex cursor-pointer flex-col overflow-hidden rounded-[24px] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#A855F7]/65"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--bg-secondary)]">
                      {blog.imageUrl ? (
                        <img
                          src={blog.imageUrl}
                          alt={blog.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#2B1554] via-[#150D29] to-[#090612]">
                          <BookOpen className="h-9 w-9 text-[#C084FC]/50" />
                        </div>
                      )}
                      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#090612]/75 px-2.5 py-1 font-mono-tech text-[10px] font-semibold text-[#E6D3B8] backdrop-blur-md">
                        <Eye className="h-3 w-3 text-[#C084FC]" /> {blog.views}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex items-center gap-2 font-mono-tech text-[10px] text-[var(--text-muted)]">
                          <span>{new Date(blog.createdAt).toLocaleDateString()}</span>
                          <span>•</span>
                          <span>{estimateReadMinutes(blog.description)} min read</span>
                        </div>
                        <h2 className="mt-1.5 font-heading text-lg font-black leading-snug text-[var(--text-primary)] group-hover:text-[#E6D3B8] transition-colors">
                          {blog.title}
                        </h2>
                        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {blog.description}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 font-mono-tech text-[10px]">
                        <span className="inline-flex items-center gap-1 text-[#E6D3B8]">
                          <User className="h-3 w-3 text-[#C084FC]" /> {blog.postedBy}
                        </span>
                        <span className="inline-flex items-center gap-1 font-heading font-bold text-[var(--accent-primary)]">
                          Read Story <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Full Blog Reader Modal */}
      <AnimatePresence>
        {activeBlog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeBlog}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.96 }}
              transition={{ duration: 0.24, ease: MOTION_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="aki-glass-panel max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-[26px] border border-[#A855F7]/35 p-6 sm:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px] text-[#E6D3B8]">
                    <span className="inline-flex items-center gap-1">
                      <User className="h-3 w-3 text-[#C084FC]" /> {activeBlog.postedBy}
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" /> {new Date(activeBlog.createdAt).toLocaleDateString()}
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {estimateReadMinutes(activeBlog.description)} min read
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 text-emerald-400">
                      <Eye className="h-3 w-3" /> {activeBlog.views} views
                    </span>
                  </div>
                  <h2 className="mt-2.5 font-heading text-2xl font-black leading-tight text-[var(--text-primary)] sm:text-3xl">
                    {activeBlog.title}
                  </h2>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleShareLink(activeBlog)}
                    aria-label="Copy link to blog"
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {copiedId === activeBlog.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" /> Share
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={closeBlog}
                    aria-label="Close blog reader"
                    className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {activeBlog.imageUrl && (
                <div className="mt-5 overflow-hidden rounded-2xl border border-white/10">
                  <img
                    src={activeBlog.imageUrl}
                    alt={activeBlog.title}
                    referrerPolicy="no-referrer"
                    className="max-h-80 w-full object-cover"
                  />
                </div>
              )}

              <div className="mt-6 whitespace-pre-wrap text-sm leading-7 text-[var(--text-secondary)] sm:text-[15px]">
                {activeBlog.description}
              </div>

              {/* Previous / Next Article Footer */}
              {sortedBlogs.length > 1 && activeIdx >= 0 && (
                <div className="mt-7 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                  <button
                    type="button"
                    onClick={() => void openBlog(sortedBlogs[(activeIdx - 1 + sortedBlogs.length) % sortedBlogs.length])}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 font-heading text-xs font-bold text-[var(--text-primary)] hover:border-[#A855F7]/60 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" /> Previous Story
                  </button>
                  <button
                    type="button"
                    onClick={() => void openBlog(sortedBlogs[(activeIdx + 1) % sortedBlogs.length])}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 font-heading text-xs font-bold text-[var(--text-primary)] hover:border-[#A855F7]/60 cursor-pointer"
                  >
                    Next Story <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
