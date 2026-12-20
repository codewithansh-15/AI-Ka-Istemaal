"use client";

import React, { useEffect, useRef } from "react";
import { NavbarSittingCharacter } from "../NavbarSittingCharacter";

interface Navbar3DDockProps {
  children: React.ReactNode;
  iceTheme?: boolean;
  scrolled?: boolean;
  characterSeatClass?: string;
}

/**
 * Interactive 3D Floating Command Navbar:
 * - Renders a beveled glass chassis with physical under-lip thickness, cursor-driven
 *   3D spatial perspective tilt (delta-time exponential damping), and a cursor-chasing
 *   purple-to-champagne-beige specular highlight.
 * - Seats NavbarSittingCharacter physically atop the dock bezel.
 */
export function Navbar3DDock({
  children,
  iceTheme = false,
  scrolled = false,
  characterSeatClass = "right-[106px] sm:right-[210px] lg:right-[248px]",
}: Navbar3DDockProps) {
  const dockRef = useRef<HTMLDivElement | null>(null);
  const glazeRef = useRef<HTMLDivElement | null>(null);
  const rimRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number>(0);
  const enabledRef = useRef(true);

  const physicsRef = useRef({
    curRx: 0,
    curRy: 0,
    curTz: 0,
    tgtRx: 0,
    tgtRy: 0,
    tgtTz: 0,
    px: 0.5,
    py: 0.5,
    active: false,
    lastTs: 0,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    enabledRef.current = !reduced && !coarse;
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const stepPhysics = (ts: number) => {
    const el = dockRef.current;
    if (!el) {
      rafRef.current = 0;
      return;
    }
    const p = physicsRef.current;
    const dt = p.lastTs ? Math.min(0.05, (ts - p.lastTs) / 1000) : 1 / 60;
    p.lastTs = ts;

    const speed = p.active ? 7.0 : 5.4;
    const alpha = 1 - Math.exp(-speed * dt);

    p.curRx += (p.tgtRx - p.curRx) * alpha;
    p.curRy += (p.tgtRy - p.curRy) * alpha;
    p.curTz += (p.tgtTz - p.curTz) * alpha;

    el.style.transform = `perspective(1200px) rotateX(${p.curRx.toFixed(2)}deg) rotateY(${p.curRy.toFixed(2)}deg) translate3d(0, 0, ${p.curTz.toFixed(2)}px)`;

    if (glazeRef.current) {
      const xPct = (p.px * 100).toFixed(1);
      const yPct = (p.py * 100).toFixed(1);
      glazeRef.current.style.opacity = p.active ? "1" : "0";
      glazeRef.current.style.background = `radial-gradient(380px circle at ${xPct}% ${yPct}%, rgba(230,211,184,0.24), rgba(168,85,247,0.22) 42%, transparent 72%)`;
    }

    if (rimRef.current) {
      const xPct = (p.px * 100).toFixed(1);
      const yPct = (p.py * 100).toFixed(1);
      rimRef.current.style.background = p.active
        ? `radial-gradient(280px circle at ${xPct}% ${yPct}%, rgba(250,245,238,0.85), rgba(192,132,252,0.75) 45%, rgba(124,58,237,0.42) 80%)`
        : iceTheme
          ? "linear-gradient(135deg, rgba(124,58,237,0.38), rgba(214,191,163,0.78), rgba(147,51,234,0.42))"
          : "linear-gradient(135deg, rgba(192,132,252,0.78), rgba(230,211,184,0.52) 50%, rgba(124,58,237,0.82))";
    }

    const rem = Math.abs(p.tgtRx - p.curRx) + Math.abs(p.tgtRy - p.curRy) + Math.abs(p.tgtTz - p.curTz);
    if (p.active || rem > 0.03) {
      rafRef.current = requestAnimationFrame(stepPhysics);
    } else {
      el.style.transform = "perspective(1200px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)";
      p.lastTs = 0;
      rafRef.current = 0;
    }
  };

  const ensureLoop = () => {
    if (!rafRef.current) {
      physicsRef.current.lastTs = 0;
      rafRef.current = requestAnimationFrame(stepPhysics);
    }
  };

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enabledRef.current || e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    const p = physicsRef.current;
    p.active = true;
    p.px = px;
    p.py = py;
    p.tgtRx = (0.5 - py) * 4.5;
    p.tgtRy = (px - 0.5) * 4.8;
    p.tgtTz = 8;
    ensureLoop();
  };

  const handleLeave = () => {
    const p = physicsRef.current;
    p.active = false;
    p.tgtRx = 0;
    p.tgtRy = 0;
    p.tgtTz = 0;
    ensureLoop();
  };

  return (
    <div className="mx-auto max-w-6xl pointer-events-auto" style={{ perspective: "1200px" }}>
      <div
        ref={dockRef}
        onPointerEnter={handleMove}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        className="relative will-change-transform"
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Dynamic 3D Under-Deck Shadow & Violet-Champagne Aura Plinth */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-x-4 -bottom-3 -z-10 h-10 rounded-full blur-2xl transition-opacity duration-500 ${
            scrolled ? "opacity-75" : "opacity-60"
          }`}
          style={{
            background: iceTheme
              ? "linear-gradient(90deg, rgba(124,58,237,0.28), rgba(214,191,163,0.52), rgba(124,58,237,0.28))"
              : "linear-gradient(90deg, rgba(124,58,237,0.48), rgba(230,211,184,0.26), rgba(168,85,247,0.52))",
          }}
        />

        {/* Cute Real-Look 3D Character Sitting Atop the Navbar Bezel */}
        <NavbarSittingCharacter
          iceTheme={iceTheme}
          className={`absolute -top-[46px] z-30 ${characterSeatClass}`}
        />

        {/* Beveled 3D Neon Glass Rim (Cursor-Reactive Specular Edge) */}
        <div
          ref={rimRef}
          className="rounded-[24px] p-[1.5px] transition-all duration-300"
          style={{
            background: iceTheme
              ? "linear-gradient(135deg, rgba(124,58,237,0.38), rgba(214,191,163,0.78), rgba(147,51,234,0.42))"
              : "linear-gradient(135deg, rgba(192,132,252,0.78), rgba(230,211,184,0.52) 50%, rgba(124,58,237,0.82))",
            boxShadow: iceTheme
              ? "0 20px 44px -16px rgba(48,24,84,0.22), 0 4px 0 rgba(124,58,237,0.16)"
              : scrolled
                ? "0 24px 56px -14px rgba(4,1,16,0.94), 0 4px 0 rgba(124,58,237,0.68), 0 0 28px -8px rgba(168,85,247,0.45)"
                : "0 22px 48px -14px rgba(4,1,16,0.88), 0 4px 0 rgba(91,33,182,0.56), 0 0 24px -10px rgba(168,85,247,0.35)",
          }}
        >
          {/* Extruded Translucent Liquid-Glass Dock Surface */}
          <div
            className={`relative overflow-hidden flex items-center justify-between gap-3 rounded-[22.5px] px-4 sm:px-6 transition-all duration-300 ${
              scrolled ? "h-14" : "h-[60px]"
            }`}
            style={{
              background: iceTheme
                ? "linear-gradient(180deg, rgba(255,253,249,0.76) 0%, rgba(242,233,220,0.68) 100%)"
                : "linear-gradient(180deg, rgba(36,20,66,0.66) 0%, rgba(15,9,32,0.74) 100%)",
              boxShadow: iceTheme
                ? "inset 0 1.5px 0 rgba(255,255,255,0.95), inset 0 -2px 6px rgba(124,58,237,0.08)"
                : "inset 0 1.5px 0 rgba(255,245,232,0.28), inset 0 -3px 12px rgba(12,4,28,0.55)",
              backdropFilter: "blur(24px) saturate(165%)",
            }}
          >
            {/* Subtle Ambient Top Edge Shimmer Line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-px opacity-75"
              style={{
                background:
                  "linear-gradient(90deg, transparent, rgba(230,211,184,0.8), rgba(192,132,252,0.85), transparent)",
              }}
            />

            {/* Dynamic Cursor Light Specular Sweep */}
            <div
              ref={glazeRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[22.5px] opacity-0 transition-opacity duration-300"
            />
            <div className="relative z-10 flex w-full items-center justify-between gap-3" style={{ transform: "translateZ(10px)" }}>
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
