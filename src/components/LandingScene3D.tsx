"use client";

import React, { useEffect, useRef } from "react";

/**
 * Ultra-lightweight, zero-dependency 2D Canvas starfield & neural constellation backdrop.
 * Replaces the 600 KB Three.js WebGL runtime for instant 0ms startup, crisp 30fps motion,
 * pointer parallax, click ripple pulse, and automatic IntersectionObserver off-screen pause.
 */
export function LandingScene3D({ iceTheme = false }: { iceTheme?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.innerWidth < 640) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const isDesktop = window.innerWidth >= 1024;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);

    let width = canvas.clientWidth || window.innerWidth;
    let height = canvas.clientHeight || window.innerHeight;

    const resize = () => {
      if (!canvas) return;
      width = canvas.clientWidth || window.innerWidth;
      height = Math.max(1, canvas.clientHeight || window.innerHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const nodeCount = isDesktop ? 36 : 20;
    const nodes = Array.from({ length: nodeCount }, () => ({
      bx: Math.random(),
      by: Math.random(),
      x: 0,
      y: 0,
      r: 1.5 + Math.random() * 2.2,
      sx: 0.3 + Math.random() * 0.45,
      sy: 0.25 + Math.random() * 0.4,
      phase: Math.random() * Math.PI * 2,
      warm: Math.random() > 0.42,
    }));

    let px = 0;
    let py = 0;
    let cx = 0;
    let cy = 0;
    let pulse = 0;
    let inView = true;
    let raf = 0;
    let lastFrame = 0;
    let t = 0;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      px = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 28;
      py = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 20;
    };
    const onDown = () => {
      pulse = 1;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });

    const tick = (now: number) => {
      if (!inView || document.hidden) {
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(tick);
      if (now - lastFrame < 32) return; // ~30fps silky background drift
      lastFrame = now;

      t += 0.018;
      pulse *= 0.92;
      cx += (px - cx) * 0.08;
      cy += (py - cy) * 0.08;

      ctx.clearRect(0, 0, width, height);

      const speed = 1 + pulse * 1.3;
      for (let i = 0; i < nodeCount; i++) {
        const n = nodes[i];
        n.x = n.bx * width + Math.sin(t * n.sx * speed + n.phase) * 22 + cx;
        n.y = n.by * height + Math.cos(t * n.sy * speed + n.phase) * 18 + cy;
      }

      // Neural constellation links
      const maxDistSq = (isDesktop ? 165 : 130) ** 2;
      ctx.lineWidth = 1;
      for (let i = 0; i < nodeCount; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodeCount; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < maxDistSq) {
            const alpha = (1 - d2 / maxDistSq) * (iceTheme ? 0.16 : 0.24);
            ctx.strokeStyle = iceTheme ? `rgba(124,58,237,${alpha.toFixed(3)})` : `rgba(168,85,247,${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Soft bokeh star points
      for (let i = 0; i < nodeCount; i++) {
        const n = nodes[i];
        ctx.fillStyle = n.warm
          ? iceTheme
            ? "rgba(124,58,237,0.52)"
            : "rgba(243,223,197,0.75)"
          : iceTheme
            ? "rgba(147,51,234,0.42)"
            : "rgba(192,132,252,0.62)";
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const start = () => {
      if (!raf && inView && !document.hidden) {
        raf = requestAnimationFrame(tick);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) start();
      },
      { threshold: 0.02 }
    );
    io.observe(canvas);

    const onVis = () => {
      if (!document.hidden) start();
    };
    document.addEventListener("visibilitychange", onVis);
    start();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [iceTheme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-95"
    />
  );
}
