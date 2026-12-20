"use client";

import React, { useEffect, useRef, useState } from "react";

/**
 * Zero-rerender GPU-accelerated cursor aura + tracking ring overlay.
 * Automatically disables itself on touch/coarse pointers and reduced-motion.
 */
export function CursorAuraLayer({ iceTheme = false }: { iceTheme?: boolean }) {
  const haloRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    let tx = -400;
    let ty = -400;
    let cx = -400;
    let cy = -400;
    let rx = -400;
    let ry = -400;
    let visible = false;

    let raf = 0;
    const tick = () => {
      if (document.hidden) {
        raf = 0;
        return;
      }
      cx += (tx - cx) * 0.14;
      cy += (ty - cy) * 0.14;
      rx += (tx - rx) * 0.28;
      ry += (ty - ry) * 0.28;

      if (haloRef.current) {
        haloRef.current.style.transform = `translate3d(${(cx - 190).toFixed(1)}px, ${(cy - 190).toFixed(1)}px, 0)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${(rx - 14).toFixed(1)}px, ${(ry - 14).toFixed(1)}px, 0)`;
      }

      if (Math.abs(tx - cx) > 0.15 || Math.abs(ty - cy) > 0.15 || Math.abs(tx - rx) > 0.15 || Math.abs(ty - ry) > 0.15) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      tx = e.clientX;
      ty = e.clientY;
      if (!visible) {
        visible = true;
        if (haloRef.current) haloRef.current.style.opacity = "1";
        if (ringRef.current) ringRef.current.style.opacity = "1";
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onLeave = () => {
      visible = false;
      if (haloRef.current) haloRef.current.style.opacity = "0";
      if (ringRef.current) ringRef.current.style.opacity = "0";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30 overflow-hidden hidden md:block">
      <div
        ref={haloRef}
        className="h-[380px] w-[380px] rounded-full opacity-0 transition-opacity duration-500 will-change-transform"
        style={{
          background: iceTheme
            ? "radial-gradient(circle, rgba(124,58,237,0.09) 0%, rgba(181,149,112,0.06) 45%, transparent 72%)"
            : "radial-gradient(circle, rgba(168,85,247,0.13) 0%, rgba(230,211,184,0.06) 42%, transparent 72%)",
        }}
      />
      <div
        ref={ringRef}
        className="fixed left-0 top-0 h-7 w-7 rounded-full border border-[#C084FC]/40 opacity-0 transition-opacity duration-300 will-change-transform shadow-[0_0_12px_rgba(168,85,247,0.28)]"
      />
    </div>
  );
}

/**
 * Magnetic hover pull wrapper for primary buttons and action pills.
 */
export function MagneticWrap({
  children,
  strength = 0.22,
  className = "",
}: {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0, active: false });

  return (
    <div
      ref={ref}
      onMouseMove={(e) => {
        if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const el = ref.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
        setOffset({
          x: Math.max(-8, Math.min(8, dx)),
          y: Math.max(-8, Math.min(8, dy)),
          active: true,
        });
      }}
      onMouseLeave={() => setOffset({ x: 0, y: 0, active: false })}
      style={{
        transform: `translate3d(${offset.x.toFixed(1)}px, ${offset.y.toFixed(1)}px, 0)`,
        transition: offset.active
          ? "transform 120ms cubic-bezier(0.22, 1, 0.36, 1)"
          : "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      className={`inline-block will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Smooth IntersectionObserver-triggered numeric count-up for real telemetry values.
 */
export function AnimatedStatNumber({
  value,
  decimals = 0,
  suffix = "",
}: {
  value: number;
  decimals?: number;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [display, setDisplay] = useState<number>(value);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(value);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true;
          const start = performance.now();
          const duration = 900;
          const step = (now: number) => {
            const progress = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - progress, 4);
            setDisplay(value * eased);
            if (progress < 1) {
              requestAnimationFrame(step);
            } else {
              setDisplay(value);
            }
          };
          requestAnimationFrame(step);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [value]);

  const formatted = decimals > 0 ? display.toFixed(decimals) : Math.round(display).toString();

  return (
    <span ref={ref}>
      {formatted}
      {suffix}
    </span>
  );
}
