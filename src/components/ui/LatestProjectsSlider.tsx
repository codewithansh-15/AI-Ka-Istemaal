"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, ChevronLeft, ChevronRight, FolderGit2, Sparkles } from "lucide-react";
import type { ResourceItem } from "@/lib/types";
import { MOTION_EASE } from "@/lib/motion";

interface LatestProjectsSliderProps {
  projects: ResourceItem[];
  embedded?: boolean;
}

const CARDS_PER_SLIDE = 3;

/**
 * Auto-sliding, newest-first "Latest Projects" 3-card showcase.
 * - Automatically sorts by newest createdAt/updatedAt so newly uploaded /admin projects appear first.
 * - Displays up to 3 cards at a time and auto-slides when more than 3 projects exist.
 * - Rises up smoothly onto the screen as the user scrolls down to grab attention.
 * - Stays cleanly empty until projects are published from /admin.
 */
export function LatestProjectsSlider({ projects, embedded = false }: LatestProjectsSliderProps) {
  const [pageIndex, setPageIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  // Automated newest-first ordering so the newest project always surfaces first
  const sortedProjects = useMemo(() => {
    return [...projects].sort((a, b) => {
      const timeA = Date.parse(a.createdAt || a.updatedAt || "") || 0;
      const timeB = Date.parse(b.createdAt || b.updatedAt || "") || 0;
      return timeB - timeA;
    });
  }, [projects]);

  const totalCount = sortedProjects.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / CARDS_PER_SLIDE));

  useEffect(() => {
    if (totalPages <= 1 || paused) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setPageIndex((prev) => (prev + 1) % totalPages);
    }, 4500);
    return () => window.clearInterval(id);
  }, [totalPages, paused]);

  const safePage = pageIndex % totalPages;
  const startIdx = safePage * CARDS_PER_SLIDE;
  const visibleProjects = sortedProjects.slice(startIdx, startIdx + CARDS_PER_SLIDE);

  const cardsContent =
    totalCount === 0 ? (
      <div className="mt-5 flex min-h-[190px] flex-col items-center justify-center rounded-[22px] border border-dashed border-[var(--border-subtle)] bg-[var(--bg-secondary)]/55 px-6 py-10 text-center">
        <Sparkles className="h-6 w-6 text-[var(--accent-primary)]/75" />
        <p className="mt-2.5 font-heading text-base font-extrabold text-[var(--text-primary)]">
          Latest Projects
        </p>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          This showcase stays empty until new projects are uploaded.
        </p>
      </div>
    ) : (
      <div className="mt-5">
        <AnimatePresence mode="wait">
          <motion.div
            key={`proj-page-${safePage}`}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -18, scale: 0.98 }}
            transition={{ duration: 0.42, ease: MOTION_EASE }}
            className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
          >
            {visibleProjects.map((project, idx) => {
              const globalRank = startIdx + idx;
              const isNewest = globalRank === 0;
              const tags = (project.metadata.stack?.length ? project.metadata.stack : project.tags).slice(0, 3);

              return (
                <motion.article
                  key={project.id}
                  initial={{ opacity: 0, y: 30, scale: 0.96 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.46, delay: idx * 0.08, ease: MOTION_EASE }}
                  className="aki-liquid-card group relative flex flex-col justify-between overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/75 p-5 text-left shadow-[0_14px_34px_-18px_rgba(5,2,14,0.85),inset_0_1px_0_rgba(255,255,255,0.07)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#A855F7]/60 hover:shadow-[0_22px_44px_-16px_rgba(168,85,247,0.45)]"
                >
                  {/* Top radiant highlight */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-5 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#C084FC]/70 to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-100"
                  />

                  <div>
                    {project.metadata.imageUrl && (
                      <div className="mb-3.5 h-32 w-full overflow-hidden rounded-2xl border border-white/10 bg-[var(--bg-surface)]">
                        <img
                          src={project.metadata.imageUrl}
                          alt={project.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      {isNewest ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6D3B8]/40 bg-gradient-to-r from-[#7C3AED]/30 to-[#A855F7]/25 px-2.5 py-0.5 font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#E6D3B8]">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          NEWEST
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-2.5 py-0.5 font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                          #{String(globalRank + 1).padStart(2, "0")}
                        </span>
                      )}
                      <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--accent-primary)]">
                        {project.metadata.publishedBy ? `BY ${project.metadata.publishedBy}` : "LIVE BUILD"}
                      </span>
                    </div>

                    <h3 className="mt-3.5 line-clamp-1 font-heading text-lg font-black tracking-[-0.025em] text-[var(--text-primary)] group-hover:text-[#E6D3B8] transition-colors">
                      {project.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {project.subtitle || project.notes || "Published AKI project."}
                    </p>

                    {tags.length > 0 && (
                      <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                        {tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-2.5 py-0.5 font-mono-tech text-[10px] text-[var(--text-secondary)]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 pt-3 border-t border-[var(--border-subtle)]/70">
                    {project.url ? (
                      <a
                        href={project.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="aki-liquid-btn inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#E6D3B8]/30 bg-gradient-to-r from-[#7C3AED] via-[#9333EA] to-[#A855F7] px-4 py-2 font-heading text-xs font-bold text-[#FAF5EE] shadow-md shadow-[#7C3AED]/30 transition-transform group-hover:scale-[1.02]"
                      >
                        Open Project <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <span className="inline-flex w-full items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 px-4 py-2 font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                        Project Saved
                      </span>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        </AnimatePresence>

        {totalPages > 1 && (
          <div className="mt-5 flex items-center justify-center gap-2">
            {Array.from({ length: totalPages }).map((_, idx) => (
              <button
                key={`slide-dot-${idx}`}
                type="button"
                aria-label={`Show projects page ${idx + 1}`}
                onClick={() => setPageIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  idx === safePage
                    ? "w-10 bg-gradient-to-r from-[#A855F7] to-[#E6D3B8]"
                    : "w-2 bg-white/20 hover:bg-white/40"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    );

  if (embedded) {
    return (
      <div
        id="latest-projects"
        className="mx-auto mt-12 max-w-5xl scroll-mt-28"
        style={{ perspective: "1300px" }}
      >
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="gsap-preview-stage aki-glass-panel aki-liquid-card relative overflow-hidden p-5 sm:p-7 will-change-transform shadow-[0_28px_70px_-24px_rgba(124,58,237,0.45)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A855F7]/40 bg-[#7C3AED]/20 px-3 py-1 font-mono-tech text-[10px] font-bold uppercase tracking-[0.2em] text-[#E6D3B8]">
                <FolderGit2 className="h-3.5 w-3.5 text-[#C084FC]" /> Latest Projects
              </span>
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Auto-synced newest builds • {totalCount > 0 ? `Showing ${visibleProjects.length} of ${totalCount}` : "Ready for uploads"}
              </span>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPageIndex((prev) => (prev - 1 + totalPages) % totalPages)}
                  aria-label="Previous projects"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/50 hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPageIndex((prev) => (prev + 1) % totalPages)}
                  aria-label="Next projects"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/50 hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {cardsContent}
        </div>
      </div>
    );
  }

  return (
    <section
      id="latest-projects"
      className="relative overflow-hidden border-t border-[var(--border-subtle)] bg-[var(--bg-primary)] py-18 sm:py-22"
    >
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-8">
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="gsap-preview-stage aki-glass-panel aki-liquid-card p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)]">
                <FolderGit2 className="h-3.5 w-3.5" /> Latest Projects
              </span>
              <h2 className="mt-1 font-heading text-2xl font-black tracking-[-0.03em] sm:text-3xl">
                Fresh builds in motion.
              </h2>
            </div>
          </div>
          {cardsContent}
        </div>
      </div>
    </section>
  );
}
