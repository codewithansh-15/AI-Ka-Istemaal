"use client";

import React, { useEffect, useRef } from "react";

interface Interactive3DCardProps {
  children: React.ReactNode;
  accentColor?: string;
  tiltStrength?: number;
  className?: string;
  as?: "div" | "article";
}

/**
 * Zero-rerender GPU-composited 3D spatial card driven purely via CSS custom properties
 * and requestAnimationFrame so pointer hover stays at a locked 60fps.
 * Automatically disables tilt on touch/coarse pointers and prefers-reduced-motion.
 */
export function Interactive3DCard({
  children,
  accentColor = "#A855F7",
  tiltStrength = 10,
  className = "",
  as = "div",
}: Interactive3DCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rimRef = useRef<HTMLDivElement | null>(null);
  const glazeRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number>(0);
  const enabledRef = useRef(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    enabledRef.current = !reduced && !coarse;
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!enabledRef.current || e.pointerType === "touch") return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    const xPct = (px * 100).toFixed(1);
    const yPct = (py * 100).toFixed(1);
    const rx = ((0.5 - py) * tiltStrength * 2).toFixed(2);
    const ry = ((px - 0.5) * tiltStrength * 2).toFixed(2);

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      if (!cardRef.current) return;
      cardRef.current.dataset.active = "true";
      cardRef.current.style.setProperty("--rx", `${rx}deg`);
      cardRef.current.style.setProperty("--ry", `${ry}deg`);
      cardRef.current.style.setProperty("--ty", "-5px");
      cardRef.current.style.setProperty("--sc", "1.015");
      if (rimRef.current) {
        rimRef.current.style.background = `radial-gradient(240px circle at ${xPct}% ${yPct}%, rgba(230,211,184,0.85), ${accentColor} 45%, transparent 78%)`;
      }
      if (glazeRef.current) {
        glazeRef.current.style.background = `radial-gradient(320px circle at ${xPct}% ${yPct}%, ${accentColor}30, rgba(230,211,184,0.12) 42%, transparent 72%)`;
      }
    });
  };

  const handleLeave = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const el = cardRef.current;
    if (!el) return;
    el.dataset.active = "false";
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--ty", "0px");
    el.style.setProperty("--sc", "1");
  };

  const Tag = as;

  return (
    <Tag
      ref={cardRef as React.RefObject<HTMLDivElement>}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      data-active="false"
      className={`aki-card aki-card-3d aki-interactive-3d relative overflow-hidden will-change-transform ${className}`}
    >
      {/* Dynamic Liquid Specular Border Rim */}
      <div
        ref={rimRef}
        aria-hidden="true"
        className="aki-card-overlay pointer-events-none absolute inset-0 rounded-[inherit]"
        style={{
          padding: "1px",
          WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMaskComposite: "xor",
          maskComposite: "exclude",
        }}
      />

      {/* Mouse-Following Caustic Glaze */}
      <div ref={glazeRef} aria-hidden="true" className="aki-card-overlay pointer-events-none absolute inset-0" />

      {/* Futuristic Corner HUD Reticle Brackets on Hover */}
      <span
        aria-hidden="true"
        className="aki-hud-corner pointer-events-none absolute left-2.5 top-2.5 h-2.5 w-2.5 rounded-tl border-l border-t"
        style={{ borderColor: accentColor }}
      />
      <span
        aria-hidden="true"
        className="aki-hud-corner pointer-events-none absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-tr border-r border-t"
        style={{ borderColor: "#E6D3B8" }}
      />
      <span
        aria-hidden="true"
        className="aki-hud-corner pointer-events-none absolute bottom-2.5 left-2.5 h-2.5 w-2.5 rounded-bl border-b border-l"
        style={{ borderColor: "#E6D3B8" }}
      />
      <span
        aria-hidden="true"
        className="aki-hud-corner pointer-events-none absolute bottom-2.5 right-2.5 h-2.5 w-2.5 rounded-br border-b border-r"
        style={{ borderColor: accentColor }}
      />

      {/* 3D Floating Content Container */}
      <div className="relative z-10 h-full" style={{ transformStyle: "preserve-3d" }}>
        {children}
      </div>
    </Tag>
  );
}
