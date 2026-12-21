"use client";

import React, { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Lenis from "lenis";

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], [role="tab"], summary, label[for], select, .cursor-pointer';
const TEXT_INPUT_SELECTOR =
  'input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, [contenteditable="true"]';

/**
 * Global Smooth Scrolling (Lenis + GSAP unified ticker) & Minimal Precision Cursor.
 * - Uses frame-rate-independent lerp for silky-smooth momentum on 60Hz/120Hz/144Hz displays.
 * - Keeps nested overflow-y scroll containers (like AI Studio chat) natively scrollable.
 * - Renders a clean, understated, unique cursor (precision dot + morphing hairline frame)
 *   on desktop fine pointers with zero React re-renders.
 */
export function SmoothExperienceProvider() {
  const router = useRouter();
  const dotRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);

  // 0. Instant cross-tab live sync whenever /admin publishes or deletes content
  useEffect(() => {
    if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("aki_live_sync");
    channel.onmessage = () => {
      router.refresh();
    };
    return () => {
      channel.close();
    };
  }, [router]);

  // 0b. Deter text copying / selection outside editable form inputs
  useEffect(() => {
    if (typeof window === "undefined") return;
    const isEditable = (target: EventTarget | null): boolean => {
      const el = target instanceof HTMLElement ? target : null;
      return Boolean(el?.closest(TEXT_INPUT_SELECTOR));
    };

    const blockEvent = (e: Event) => {
      if (isEditable(e.target)) return;
      e.preventDefault();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditable(e.target)) return;
      if ((e.ctrlKey || e.metaKey) && ["c", "x", "a", "u", "s"].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };

    document.addEventListener("copy", blockEvent);
    document.addEventListener("cut", blockEvent);
    document.addEventListener("selectstart", blockEvent);
    document.addEventListener("contextmenu", blockEvent);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("copy", blockEvent);
      document.removeEventListener("cut", blockEvent);
      document.removeEventListener("selectstart", blockEvent);
      document.removeEventListener("contextmenu", blockEvent);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  // 1. Snappy, ultra-smooth global Lenis scroll (zero GSAP bundle weight on non-landing routes)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      lerp: 0.12,
      smoothWheel: true,
      wheelMultiplier: 1.0,
      touchMultiplier: 1.15,
      syncTouch: false,
      infinite: false,
      prevent: (node) => {
        let el: HTMLElement | null = node;
        while (el && el !== document.body && el !== document.documentElement) {
          if (el.hasAttribute("data-lenis-prevent")) return true;
          const style = window.getComputedStyle(el);
          const overflowY = style.overflowY;
          if (
            (overflowY === "auto" || overflowY === "scroll") &&
            el.scrollHeight > el.clientHeight + 2
          ) {
            return true;
          }
          el = el.parentElement;
        }
        return false;
      },
    });

    let rafId = 0;
    const raf = (time: number) => {
      if (!document.hidden) {
        lenis.raf(time);
      }
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    // Silky anchor link scrolling for in-page navigation
    const onAnchorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const hash = anchor.getAttribute("href");
      if (!hash || hash === "#") return;
      const dest = document.querySelector(hash) as HTMLElement | null;
      if (!dest) return;
      e.preventDefault();
      lenis.scrollTo(dest, { offset: -92, duration: 0.85 });
      if (window.history?.pushState) {
        window.history.pushState(null, "", hash);
      }
    };

    document.addEventListener("click", onAnchorClick);

    return () => {
      document.removeEventListener("click", onAnchorClick);
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  // 2. Plain, clean, unique minimal cursor (precision dot + morphing hairline frame)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const html = document.documentElement;
    html.classList.add("aki-custom-cursor");

    let tx = -100;
    let ty = -100;
    let fx = -100;
    let fy = -100;
    let visible = false;
    let pressed = false;
    let mode: "default" | "interactive" | "text" = "default";
    let raf = 0;
    let lastTime = 0;

    const applyModeStyles = () => {
      const dot = dotRef.current;
      const frame = frameRef.current;
      if (!dot || !frame) return;

      frame.dataset.mode = mode;
      frame.dataset.pressed = pressed ? "true" : "false";
      dot.dataset.mode = mode;
      dot.dataset.pressed = pressed ? "true" : "false";
    };

    const tick = (now: number) => {
      if (document.hidden) {
        raf = 0;
        lastTime = 0;
        return;
      }

      // Frame-rate-independent exponential smoothing (consistent & ultra-accurate on 60Hz/120Hz/144Hz)
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60;
      lastTime = now;
      const alpha = 1 - Math.exp(-26 * dt);

      fx += (tx - fx) * alpha;
      fy += (ty - fy) * alpha;

      if (frameRef.current) {
        frameRef.current.style.transform = `translate3d(${fx.toFixed(2)}px, ${fy.toFixed(2)}px, 0)`;
      }

      if (Math.abs(tx - fx) > 0.05 || Math.abs(ty - fy) > 0.05) {
        raf = requestAnimationFrame(tick);
      } else {
        fx = tx;
        fy = ty;
        if (frameRef.current) {
          frameRef.current.style.transform = `translate3d(${fx.toFixed(2)}px, ${fy.toFixed(2)}px, 0)`;
        }
        raf = 0;
        lastTime = 0;
      }
    };

    const updateModeFromTarget = (target: EventTarget | null) => {
      const el = target instanceof HTMLElement ? target : null;
      let nextMode: "default" | "interactive" | "text" = "default";
      if (el?.closest(TEXT_INPUT_SELECTOR)) {
        nextMode = "text";
      } else if (el?.closest(INTERACTIVE_SELECTOR)) {
        nextMode = "interactive";
      }
      if (nextMode !== mode) {
        mode = nextMode;
        applyModeStyles();
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      tx = e.clientX;
      ty = e.clientY;

      // Zero-latency exact dot positioning directly on pointermove
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
      }

      if (!visible) {
        visible = true;
        fx = tx;
        fy = ty;
        if (frameRef.current) {
          frameRef.current.style.transform = `translate3d(${fx.toFixed(2)}px, ${fy.toFixed(2)}px, 0)`;
          frameRef.current.style.opacity = "1";
        }
        if (dotRef.current) dotRef.current.style.opacity = "1";
      }

      updateModeFromTarget(e.target);

      if (!raf) {
        lastTime = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pressed = true;
      applyModeStyles();
    };

    const onUp = () => {
      if (!pressed) return;
      pressed = false;
      applyModeStyles();
    };

    const onLeave = () => {
      visible = false;
      if (dotRef.current) dotRef.current.style.opacity = "0";
      if (frameRef.current) frameRef.current.style.opacity = "0";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("mouseleave", onLeave, { passive: true });
    window.addEventListener("blur", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      html.classList.remove("aki-custom-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] hidden overflow-hidden md:block"
    >
      {/* Trailing minimalist hairline frame (morphs cleanly on hover / text / press) */}
      <div
        ref={frameRef}
        data-mode="default"
        data-pressed="false"
        className="aki-cursor-frame fixed left-0 top-0 opacity-0 will-change-transform"
      />
      {/* Exact zero-lag precision center dot */}
      <div
        ref={dotRef}
        data-mode="default"
        data-pressed="false"
        className="aki-cursor-dot fixed left-0 top-0 opacity-0 will-change-transform"
      />
    </div>
  );
}
