"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

const PHRASES = [
  "Hey! I'm watching your cursor!",
  "Try asking the AI bar above!",
  "Press Ctrl+K anytime!",
  "I follow along while you scroll!",
];

export function AkiCompanion({ iceTheme = false }: { iceTheme?: boolean }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const target = useRef({
    ex: 0,
    ey: 0,
    headX: 0,
    headY: 0,
    headRot: 0,
    scrollBounce: 0,
    rightArmRot: -16,
    wristRot: 0,
    leftArmRot: 15,
  });
  const current = useRef({
    ex: 0,
    ey: 0,
    headX: 0,
    headY: 0,
    headRot: 0,
    scrollBounce: 0,
    rightArmRot: -16,
    wristRot: 0,
    leftArmRot: 15,
  });

  const bounceGroupRef = useRef<SVGGElement | null>(null);
  const torsoGroupRef = useRef<SVGGElement | null>(null);
  const headGroupRef = useRef<SVGGElement | null>(null);
  const leftArmGroupRef = useRef<SVGGElement | null>(null);
  const rightArmGroupRef = useRef<SVGGElement | null>(null);
  const wristGroupRef = useRef<SVGGElement | null>(null);
  const leftIrisRef = useRef<SVGGElement | null>(null);
  const rightIrisRef = useRef<SVGGElement | null>(null);

  const [blinking, setBlinking] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [happy, setHappy] = useState(false);
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [clickBubble, setClickBubble] = useState<string | null>(null);
  const hoveredRef = useRef(false);
  const happyRef = useRef(false);
  const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    hoveredRef.current = hovered;
  }, [hovered]);

  useEffect(() => {
    happyRef.current = happy;
  }, [happy]);

  // Continuous global cursor + scroll + articulated arm/wave tracking
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let lastScrollY = window.scrollY;
    const startTime = performance.now();
    let cachedCx = 90;
    let cachedCy = window.innerHeight - 100;

    const updateAnchor = () => {
      const el = rootRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      cachedCx = rect.left + rect.width * 0.5;
      cachedCy = rect.top + rect.height * 0.34;
    };
    updateAnchor();

    const onPointerMove = (e: PointerEvent) => {
      if (prefersReduced || e.pointerType === "touch") return;
      const dx = e.clientX - cachedCx;
      const dy = e.clientY - cachedCy;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);

      const eyeTravel = Math.min(5.2, dist / 35);
      target.current.ex = Math.cos(angle) * eyeTravel;
      target.current.ey = Math.sin(angle) * eyeTravel * 0.78;
      target.current.headX = Math.max(-6, Math.min(6, dx / 85));
      target.current.headY = Math.max(-4.5, Math.min(4.5, dy / 95));
      target.current.headRot = Math.max(-7, Math.min(7, dx / 100));
    };

    const onScroll = () => {
      if (prefersReduced) return;
      const delta = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      target.current.scrollBounce = Math.max(-9, Math.min(9, delta * 0.32));
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updateAnchor, { passive: true });

    let raf = 0;
    let lastFrame = 0;
    const tick = (now: number) => {
      if (document.hidden) {
        raf = 0;
        return;
      }
      // Throttle SVG updates (~30fps) and sleep automatically when settled & idle
      if (now - lastFrame < 32) {
        raf = requestAnimationFrame(tick);
        return;
      }
      lastFrame = now;
      const c = current.current;
      const t = target.current;
      const elapsed = (now - startTime) * 0.001;

      t.scrollBounce *= 0.8;

      if (prefersReduced) {
        t.rightArmRot = hoveredRef.current || happyRef.current ? -148 : -15;
        t.wristRot = 0;
        t.leftArmRot = 15;
      } else if (happyRef.current) {
        t.rightArmRot = -152 + Math.sin(elapsed * 12) * 10;
        t.wristRot = Math.sin(elapsed * 14) * 20;
        t.leftArmRot = 26 + Math.sin(elapsed * 10) * 8;
      } else if (hoveredRef.current) {
        t.rightArmRot = -148 + Math.sin(elapsed * 7.5) * 8;
        t.wristRot = Math.sin(elapsed * 9.5) * 18;
        t.leftArmRot = 18 + Math.sin(elapsed * 2.2) * 3;
      } else {
        t.rightArmRot = -15;
        t.wristRot = 0;
        t.leftArmRot = 15;
      }

      c.ex += (t.ex - c.ex) * 0.24;
      c.ey += (t.ey - c.ey) * 0.24;
      c.headX += (t.headX - c.headX) * 0.16;
      c.headY += (t.headY - c.headY) * 0.16;
      c.headRot += (t.headRot - c.headRot) * 0.16;
      c.scrollBounce += (t.scrollBounce - c.scrollBounce) * 0.26;
      c.rightArmRot += (t.rightArmRot - c.rightArmRot) * 0.22;
      c.wristRot += (t.wristRot - c.wristRot) * 0.28;
      c.leftArmRot += (t.leftArmRot - c.leftArmRot) * 0.2;

      bounceGroupRef.current?.setAttribute("transform", `translate(0, ${(c.scrollBounce * 0.55).toFixed(2)})`);
      torsoGroupRef.current?.setAttribute(
        "transform",
        `translate(${(c.headX * 0.3).toFixed(2)}, ${(c.headY * 0.2).toFixed(2)})`
      );
      headGroupRef.current?.setAttribute(
        "transform",
        `translate(${c.headX.toFixed(2)}, ${c.headY.toFixed(2)}) rotate(${c.headRot.toFixed(2)}, 90, 78)`
      );
      leftArmGroupRef.current?.setAttribute("transform", `translate(58, 128) rotate(${c.leftArmRot.toFixed(2)})`);
      rightArmGroupRef.current?.setAttribute("transform", `translate(122, 128) rotate(${c.rightArmRot.toFixed(2)})`);
      wristGroupRef.current?.setAttribute("transform", `translate(0, 29) rotate(${c.wristRot.toFixed(2)})`);
      const eyeTransform = `translate(${c.ex.toFixed(2)}, ${c.ey.toFixed(2)})`;
      leftIrisRef.current?.setAttribute("transform", eyeTransform);
      rightIrisRef.current?.setAttribute("transform", eyeTransform);

      const settled =
        !hoveredRef.current &&
        !happyRef.current &&
        Math.abs(t.ex - c.ex) < 0.05 &&
        Math.abs(t.ey - c.ey) < 0.05 &&
        Math.abs(t.headX - c.headX) < 0.05 &&
        Math.abs(t.scrollBounce) < 0.05 &&
        Math.abs(t.rightArmRot - c.rightArmRot) < 0.08;

      if (!settled) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    const wake = () => {
      if (!raf && !document.hidden) {
        raf = requestAnimationFrame(tick);
      }
    };

    const onPointerMoveWake = (e: PointerEvent) => {
      onPointerMove(e);
      wake();
    };
    const onScrollWake = () => {
      onScroll();
      wake();
    };

    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("scroll", onScroll);
    window.addEventListener("pointermove", onPointerMoveWake, { passive: true });
    window.addEventListener("scroll", onScrollWake, { passive: true });

    const onVisibility = () => {
      if (!document.hidden) wake();
    };
    document.addEventListener("visibilitychange", onVisibility);
    wake();

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointerMoveWake);
      window.removeEventListener("scroll", onScrollWake);
      window.removeEventListener("resize", updateAnchor);
    };
  }, []);

  // Natural blinking cycle
  useEffect(() => {
    const id = setInterval(() => {
      setBlinking(true);
      setTimeout(() => setBlinking(false), 130);
    }, 3600);
    return () => {
      clearInterval(id);
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    };
  }, []);

  const handleInteract = () => {
    setHappy(true);
    const nextIdx = (phraseIdx + 1) % PHRASES.length;
    setPhraseIdx(nextIdx);
    setClickBubble(PHRASES[nextIdx]);
    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    setTimeout(() => setHappy(false), 1300);
    bubbleTimerRef.current = setTimeout(() => setClickBubble(null), 2900);
  };

  const activeBubble = clickBubble ?? (hovered ? "Hii! 👋" : null);

  return (
    <div
      ref={rootRef}
      className="fixed bottom-3 left-3 sm:bottom-5 sm:left-5 z-40 pointer-events-none select-none origin-bottom-left scale-[0.78] sm:scale-100"
    >
      {/* Speech Bubble ("Hii!" on hover, helpful tips on click) */}
      <AnimatePresence mode="wait">
        {activeBubble && (
          <motion.div
            key={activeBubble}
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.94 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="aki-glass-panel pointer-events-none absolute -top-11 left-3 z-20 whitespace-nowrap px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-xl"
          >
            {activeBubble}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Real-Life Cute Full-Body Character (No Robot Look, No Box) */}
      <motion.button
        type="button"
        onClick={handleInteract}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        animate={happy ? { y: [0, -15, 0, -7, 0] } : { y: [0, -3, 0] }}
        transition={
          happy
            ? { duration: 0.55, ease: "easeOut" }
            : { duration: 3.6, repeat: Infinity, ease: "easeInOut" }
        }
        aria-label="Cute character companion that waves hello on hover and tracks your cursor"
        title="Hii!"
        className="pointer-events-auto relative cursor-pointer overflow-visible focus:outline-none"
      >
        <AnimatePresence>
          {happy && (
            <>
              <motion.span
                initial={{ opacity: 0, y: 0, scale: 0.5 }}
                animate={{ opacity: [0, 1, 0], y: -26, x: -14, scale: 1.15 }}
                transition={{ duration: 0.8 }}
                className="pointer-events-none absolute left-5 top-3 text-sm text-rose-400"
              >
                ♥
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 0, scale: 0.5 }}
                animate={{ opacity: [0, 1, 0], y: -30, x: 18, scale: 1.15 }}
                transition={{ duration: 0.85, delay: 0.08 }}
                className="pointer-events-none absolute right-5 top-2 text-sm text-[#E6D3B8]"
              >
                ✦
              </motion.span>
            </>
          )}
        </AnimatePresence>

        <svg
          width="156"
          height="196"
          viewBox="-6 -6 196 238"
          fill="none"
          className="overflow-visible drop-shadow-[0_18px_26px_rgba(2,8,23,0.42)]"
        >
          <defs>
            {/* Warm Natural Skin Shading */}
            <radialGradient id="skin3D" cx="42%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#FFE6D5" />
              <stop offset="62%" stopColor="#F7C4A8" />
              <stop offset="100%" stopColor="#E39D7D" />
            </radialGradient>

            {/* Warm Chestnut Hair Shading */}
            <radialGradient id="hair3D" cx="38%" cy="22%" r="74%">
              <stop offset="0%" stopColor="#5C3D2E" />
              <stop offset="55%" stopColor="#3B241A" />
              <stop offset="100%" stopColor="#22130D" />
            </radialGradient>

            {/* Cozy Logo-Purple Sweater */}
            <linearGradient id="sweater3D" x1="50" y1="115" x2="130" y2="182" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A855F7" />
              <stop offset="55%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#4C1D95" />
            </linearGradient>

            {/* Local Sleeve Gradient (pivots cleanly with arm) */}
            <linearGradient id="sleeve3D" x1="0" y1="0" x2="0" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A855F7" />
              <stop offset="65%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#5B21B6" />
            </linearGradient>

            {/* Cozy Warm Beige Knit Scarf */}
            <linearGradient id="scarf3D" x1="55" y1="112" x2="125" y2="145" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F5E9D6" />
              <stop offset="100%" stopColor="#D6BFA3" />
            </linearGradient>

            {/* Expressive Human Iris */}
            <radialGradient id="humanIris" cx="45%" cy="42%" r="60%">
              <stop offset="0%" stopColor="#C084FC" />
              <stop offset="55%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#2E1065" />
            </radialGradient>
          </defs>

          {/* Soft Natural Ground Shadow */}
          <ellipse
            cx="90"
            cy="218"
            rx="42"
            ry="7"
            fill={iceTheme ? "rgba(15, 42, 84, 0.16)" : "rgba(2, 8, 23, 0.5)"}
          />

          <g ref={bounceGroupRef} transform="translate(0, 0)">
            {/* === LEGS, PANTS & REAL SNEAKERS === */}
            <g>
              {/* Left Leg + Sneaker */}
              <rect x="65" y="168" width="19" height="27" rx="8" fill="#1E293B" />
              <path
                d="M52 199 C52 190, 86 190, 86 200 L86 208 C86 212, 82 214, 75 214 L58 214 C53 214, 52 210, 52 205 Z"
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth="1.2"
              />
              <rect x="53" y="209" width="32" height="5" rx="2.5" fill="#A855F7" />
              <path d="M62 197 L75 197" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />

              {/* Right Leg + Sneaker */}
              <rect x="96" y="168" width="19" height="27" rx="8" fill="#1E293B" />
              <path
                d="M94 200 C94 190, 128 190, 128 199 L128 205 C128 210, 127 214, 122 214 L105 214 C98 214, 94 212, 94 208 Z"
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth="1.2"
              />
              <rect x="95" y="209" width="32" height="5" rx="2.5" fill="#A855F7" />
              <path d="M105 197 L118 197" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
            </g>

            {/* === COZY SWEATER TORSO & ARTICULATED WAVING HANDS === */}
            <g ref={torsoGroupRef} transform="translate(0, 0)">
              {/* Left Arm & Real Hand (anchored cleanly at shoulder socket 58, 128) */}
              <g ref={leftArmGroupRef} transform="translate(58, 128) rotate(15)">
                <circle cx="0" cy="0" r="8.5" fill="url(#sleeve3D)" />
                <rect x="-8.5" y="0" width="17" height="27" rx="8.5" fill="url(#sleeve3D)" />
                <rect x="-9" y="21" width="18" height="6" rx="3" fill="#5B21B6" />
                <g transform="translate(0, 29)">
                  <rect x="-4" y="-3" width="8" height="6" rx="3" fill="url(#skin3D)" />
                  <ellipse cx="0" cy="6" rx="7" ry="6.8" fill="url(#skin3D)" />
                  <ellipse cx="-6.2" cy="4.2" rx="2.7" ry="4.4" transform="rotate(-25 -6.2 4.2)" fill="url(#skin3D)" />
                </g>
              </g>

              {/* Right Arm & Waving Hand (anchored cleanly at shoulder socket 122, 128; raises high on hover!) */}
              <g ref={rightArmGroupRef} transform="translate(122, 128) rotate(-16)">
                <circle cx="0" cy="0" r="8.5" fill="url(#sleeve3D)" />
                <rect x="-8.5" y="0" width="17" height="27" rx="8.5" fill="url(#sleeve3D)" />
                <rect x="-9" y="21" width="18" height="6" rx="3" fill="#5B21B6" />
                {/* Articulated Wrist + Cute Open Waving Hand */}
                <g ref={wristGroupRef} transform="translate(0, 29) rotate(0)">
                  <rect x="-4" y="-3" width="8" height="6" rx="3" fill="url(#skin3D)" />
                  {/* Palm */}
                  <ellipse cx="0" cy="6" rx="7.2" ry="6.5" fill="url(#skin3D)" />
                  {/* Fingers (subtle fan when raised/waving) */}
                  <rect x="-6.4" y="8" width="3" height="6.5" rx="1.5" fill="url(#skin3D)" />
                  <rect x="-2.9" y="9" width="3" height="7.5" rx="1.5" fill="url(#skin3D)" />
                  <rect x="0.6" y="8.8" width="3" height="7.2" rx="1.5" fill="url(#skin3D)" />
                  <rect x="4.1" y="7.5" width="2.8" height="5.8" rx="1.4" fill="url(#skin3D)" />
                  {/* Thumb */}
                  <ellipse cx="6.5" cy="4.5" rx="2.7" ry="4.5" transform="rotate(28 6.5 4.5)" fill="url(#skin3D)" />
                </g>
              </g>

              {/* Sweater Body */}
              <path
                d="M54 126 C54 114, 126 114, 126 126 L130 166 C130 176, 112 179, 90 179 C68 179, 50 176, 50 166 Z"
                fill="url(#sweater3D)"
              />
              {/* Sweater Pocket & Cozy Ribbed Hem */}
              <path d="M68 152 L112 152 L115 168 L65 168 Z" fill="rgba(245,233,214,0.16)" stroke="rgba(245,233,214,0.22)" strokeWidth="1" />
              <rect x="52" y="170" width="76" height="8" rx="4" fill="#5B21B6" />

              {/* Cozy Mint Scarf around neck */}
              <path d="M62 117 Q90 131 118 117 Q122 128 112 132 Q90 139 68 132 Q58 128 62 117 Z" fill="url(#scarf3D)" />
              <rect x="96" y="126" width="15" height="24" rx="6" fill="url(#scarf3D)" />
            </g>

            {/* === REAL-LIFE CUTE HEAD, HAIR & EXPRESSIVE EYES === */}
            <g ref={headGroupRef} transform="translate(0, 0) rotate(0, 90, 78)">
              {/* Back Hair Volume */}
              <ellipse cx="90" cy="70" rx="53" ry="50" fill="url(#hair3D)" />

              {/* Cute Ears */}
              <circle cx="40" cy="82" r="10.5" fill="url(#skin3D)" />
              <circle cx="41" cy="82" r="5.5" fill="#E39D7D" opacity="0.55" />
              <circle cx="140" cy="82" r="10.5" fill="url(#skin3D)" />
              <circle cx="139" cy="82" r="5.5" fill="#E39D7D" opacity="0.55" />

              {/* Soft Face */}
              <path
                d="M44 74 C44 40, 136 40, 136 74 C136 108, 116 122, 90 122 C64 122, 44 108, 44 74 Z"
                fill="url(#skin3D)"
              />

              {/* Soft Natural Eyebrows */}
              <path d="M58 64 Q67 60 76 63" stroke="#3B241A" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              <path d="M104 63 Q113 60 122 64" stroke="#3B241A" strokeWidth="2.4" strokeLinecap="round" fill="none" />

              {/* Warm Rosy Cheeks */}
              <ellipse cx="57" cy="94" rx="8.5" ry="4.5" fill="#FB7185" opacity={hovered || happy ? 0.52 : 0.34} />
              <ellipse cx="123" cy="94" rx="8.5" ry="4.5" fill="#FB7185" opacity={hovered || happy ? 0.52 : 0.34} />

              {/* Real Human Eyes (White Sclera + Blue Iris + Pupil + Dual Catchlights!) */}
              {happy ? (
                <>
                  <path d="M58 81 Q68 70 78 81" stroke="#3B241A" strokeWidth="3.5" strokeLinecap="round" fill="none" />
                  <path d="M102 81 Q112 70 122 81" stroke="#3B241A" strokeWidth="3.5" strokeLinecap="round" fill="none" />
                </>
              ) : blinking ? (
                <>
                  <path d="M58 80 Q68 83 78 80" stroke="#3B241A" strokeWidth="3.2" strokeLinecap="round" fill="none" />
                  <path d="M102 80 Q112 83 122 80" stroke="#3B241A" strokeWidth="3.2" strokeLinecap="round" fill="none" />
                </>
              ) : (
                <>
                  {/* Left Eye Socket (White Sclera) */}
                  <ellipse cx="68" cy="79" rx="11.5" ry="12.5" fill="#FFFFFF" />
                  {/* Tracking Iris + Pupil */}
                  <g ref={leftIrisRef} transform="translate(0, 0)">
                    <circle cx="68" cy="79" r="7.5" fill="url(#humanIris)" />
                    <circle cx="68" cy="79" r="4" fill="#0B1324" />
                    <circle cx="65" cy="75.5" r="2.6" fill="#FFFFFF" />
                    <circle cx="71" cy="82" r="1.2" fill="#FFFFFF" opacity="0.85" />
                  </g>
                  {/* Eyelash Lid Curve */}
                  <path d="M56 76 Q68 64 80 76" stroke="#22130D" strokeWidth="2.8" strokeLinecap="round" fill="none" />

                  {/* Right Eye Socket (White Sclera) */}
                  <ellipse cx="112" cy="79" rx="11.5" ry="12.5" fill="#FFFFFF" />
                  {/* Tracking Iris + Pupil */}
                  <g ref={rightIrisRef} transform="translate(0, 0)">
                    <circle cx="112" cy="79" r="7.5" fill="url(#humanIris)" />
                    <circle cx="112" cy="79" r="4" fill="#0B1324" />
                    <circle cx="109" cy="75.5" r="2.6" fill="#FFFFFF" />
                    <circle cx="115" cy="82" r="1.2" fill="#FFFFFF" opacity="0.85" />
                  </g>
                  {/* Eyelash Lid Curve */}
                  <path d="M100 76 Q112 64 124 76" stroke="#22130D" strokeWidth="2.8" strokeLinecap="round" fill="none" />
                </>
              )}

              {/* Cute Little Nose & Warm Smile */}
              <path d="M88 89 Q90 92 92 89" stroke="#C98365" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              <path
                d={happy || hovered ? "M80 100 Q90 110 100 100" : "M82 101 Q90 107 98 101"}
                stroke="#B45348"
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
              />

              {/* Tousled Front Hair Bangs & Cute Hair Cowlick */}
              <path
                d="M39 68 C40 30, 140 30, 141 68 C134 55, 122 48, 108 55 C98 44, 82 44, 72 56 C58 49, 46 56, 39 68 Z"
                fill="url(#hair3D)"
              />
              {/* Cute Top Hair Strand */}
              <path d="M86 30 Q95 16 105 27 Q96 27 91 33 Z" fill="url(#hair3D)" />
              {/* Glossy Hair Shine */}
              <path
                d="M58 43 Q88 33 118 42"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          </g>
        </svg>
      </motion.button>
    </div>
  );
}
