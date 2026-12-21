"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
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

const TOTAL_GRID_SLOTS = 60; // 3 columns × 20 vertical rows scrolling down

function estimateReadMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

export function BlogsView({ initialBlogs }: { initialBlogs: BlogPostItem[] }) {
  const [blogs, setBlogs] = useState<BlogPostItem[]>(initialBlogs);
  const [activeBlog, setActiveBlog] = useState<BlogPostItem | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "published">("published");
  const [copiedId, setCopiedId] = useState<string | null>(null);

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
    const count = Math.max(TOTAL_GRID_SLOTS, sortedBlogs.length);
    return Array.from({ length: count }, (_, index) => ({
      index,
      slotLabel: String(index + 1).padStart(2, "0"),
      blog: sortedBlogs[index] ?? null,
    }));
  }, [sortedBlogs]);

  const activeIdx = activeBlog ? sortedBlogs.findIndex((b) => b.id === activeBlog.id) : -1;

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
    <div className="relative min-h-screen overflow-x-hidden bg-[var(--bg-primary)] text-[var(--text-primary)]">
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
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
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

      <main id="main-content" className="relative z-10 mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        {/* Header + Search + View Switcher */}
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)]">
              <BookOpen className="h-3.5 w-3.5" /> AKI Daily Journal
            </span>
            <h1 className="mt-2 font-heading text-4xl font-black tracking-[-0.04em] sm:text-5xl">
              All Daily Blogs
            </h1>
            <p className="mt-2.5 type-body">
              Scroll down to read published articles, AI insights, and daily updates from AI Ka Istemaal.
            </p>
          </div>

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
                onClick={() => setViewMode("published")}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-mono-tech text-[10px] font-bold transition-colors cursor-pointer ${
                  viewMode === "published"
                    ? "bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-[#FAF5EE]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Rows3 className="h-3 w-3" /> Published ({sortedBlogs.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-mono-tech text-[10px] font-bold transition-colors cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-[#FAF5EE]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <LayoutGrid className="h-3 w-3" /> Full 3×20 Grid
              </button>
            </div>
          </div>
        </div>

        {/* Vertical 3-Column Grid with Generous Margins (scroll down, never sideways) */}
        {viewMode === "published" ? (
          sortedBlogs.length === 0 ? (
            <div className="aki-glass-panel mt-10 flex flex-col items-center justify-center rounded-[26px] border border-dashed border-[var(--border-subtle)] px-6 py-16 text-center">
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
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {sortedBlogs.map((blog, idx) => (
                <motion.article
                  key={blog.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.25), ease: MOTION_EASE }}
                  onClick={() => void openBlog(blog)}
                  className="aki-glass-panel aki-liquid-card group flex cursor-pointer flex-col overflow-hidden rounded-[24px] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#A855F7]/65 hover:shadow-[0_18px_40px_-16px_rgba(168,85,247,0.45)]"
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
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090612]/80 via-transparent to-transparent" />
                    <span className="absolute left-3 top-3 rounded-full border border-[#E6D3B8]/35 bg-[#090612]/75 px-2.5 py-0.5 font-mono-tech text-[9px] font-bold uppercase tracking-widest text-[#E6D3B8] backdrop-blur-md">
                      {idx === 0 ? "LATEST" : `#${String(idx + 1).padStart(2, "0")}`}
                    </span>
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#090612]/75 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-[#E6D3B8] backdrop-blur-md">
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
                      <h2 className="mt-1.5 line-clamp-2 font-heading text-lg font-black leading-snug text-[var(--text-primary)] group-hover:text-[#E6D3B8] transition-colors">
                        {blog.title}
                      </h2>
                      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {blog.description}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 font-mono-tech text-[10px]">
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
          )
        ) : (
          /* Full 3-Column × 20-Row Vertical Grid (scrolls down cleanly with full margins) */
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {gridSlots.map(({ index, slotLabel, blog }) => {
              if (blog) {
                return (
                  <article
                    key={blog.id}
                    onClick={() => void openBlog(blog)}
                    className="aki-glass-panel aki-liquid-card group flex cursor-pointer flex-col overflow-hidden rounded-[24px] border border-[var(--border-default)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#A855F7]/70 hover:shadow-[0_18px_40px_-16px_rgba(168,85,247,0.45)]"
                  >
                    <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-[var(--bg-secondary)]">
                      {blog.imageUrl ? (
                        <img
                          src={blog.imageUrl}
                          alt={blog.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#2B1554] via-[#150D29] to-[#090612]">
                          <BookOpen className="h-8 w-8 text-[#C084FC]/60" />
                        </div>
                      )}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090612]/80 via-transparent to-transparent" />
                      <span className="absolute left-3 top-3 rounded-full border border-[#E6D3B8]/35 bg-[#090612]/75 px-2.5 py-0.5 font-mono-tech text-[9px] font-bold uppercase tracking-widest text-[#E6D3B8] backdrop-blur-md">
                        {index === 0 ? "LATEST" : `#${slotLabel}`}
                      </span>
                      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#090612]/75 px-2.5 py-0.5 font-mono-tech text-[10px] font-semibold text-[#FAF5EE] backdrop-blur-md">
                        <Eye className="h-3 w-3 text-[#C084FC]" /> {blog.views}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <h2 className="line-clamp-2 font-heading text-lg font-black leading-snug text-[var(--text-primary)] group-hover:text-[#E6D3B8] transition-colors">
                          {blog.title}
                        </h2>
                        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {blog.description}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 font-mono-tech text-[10px] text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1 truncate text-[#E6D3B8]">
                          <User className="h-3 w-3 text-[#C084FC]" /> {blog.postedBy}
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-heading font-bold text-[var(--accent-primary)]">
                          Read <ArrowUpRight className="h-3 w-3" />
                        </span>
                      </div>
                    </div>
                  </article>
                );
              }

              return (
                <div
                  key={`all-blog-slot-${slotLabel}`}
                  className="flex min-h-[240px] flex-col items-center justify-center rounded-[24px] border border-dashed border-[var(--border-subtle)]/55 bg-[var(--bg-surface)]/25 p-6 text-center opacity-60"
                >
                  <Sparkles className="h-4 w-4 text-[#A855F7]/45" />
                  <span className="mt-2 font-mono-tech text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--text-muted)]">
                    SLOT #{slotLabel}
                  </span>
                </div>
              );
            })}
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
