"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

const MINI_NOTES = [
  "Hi! Ready to launch?",
  "Hover nav tabs for 3D!",
  "Click me to say hi ✨",
  "Ctrl+K opens quick search!",
];

/**
 * High-detail realistic-3D stylized companion seated directly on top of the 3D navbar bezel.
 * Features subsurface-lit skin gradients, clipped almond eyes with sclera shadow & 60fps iris tracking,
 * layered hair strands, hoodie drawstrings, knit scarf, kicking denim legs & sneakers, blinking, and hover wave.
 */
export function NavbarSittingCharacter({
  iceTheme = false,
  className = "",
}: {
  iceTheme?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const rootRef = useRef<HTMLDivElement | null>(null);
  const headGroupRef = useRef<SVGGElement | null>(null);
  const leftIrisRef = useRef<SVGGElement | null>(null);
  const rightIrisRef = useRef<SVGGElement | null>(null);
  const leftLegRef = useRef<SVGGElement | null>(null);
  const rightLegRef = useRef<SVGGElement | null>(null);
  const waveArmRef = useRef<SVGGElement | null>(null);

  const [hovered, setHovered] = useState(false);
  const [bouncing, setBouncing] = useState(false);
  const [blinking, setBlinking] = useState(false);
  const [tipIdx, setTipIdx] = useState<number | null>(null);

  const hoveredRef = useRef(false);
  const bouncingRef = useRef(false);
  const tipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    hoveredRef.current = hovered;
  }, [hovered]);

  useEffect(() => {
    bouncingRef.current = bouncing;
  }, [bouncing]);

  // Natural blinking loop
  useEffect(() => {
    let closedTimer: ReturnType<typeof setTimeout> | null = null;
    const interval = setInterval(() => {
      setBlinking(true);
      closedTimer = setTimeout(() => setBlinking(false), 125);
    }, 3600);
    return () => {
      clearInterval(interval);
      if (closedTimer) clearTimeout(closedTimer);
      if (tipTimerRef.current) clearTimeout(tipTimerRef.current);
    };
  }, []);

  // 60fps pointer iris/head tracking + cute seated leg kick + hover wave
  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (reduced) return;

    const target = { ex: 0, ey: 0, headRot: 0, headX: 0, headY: 0, armRot: 12 };
    const cur = { ex: 0, ey: 0, headRot: 0, headX: 0, headY: 0, armRot: 12 };
    const startTime = performance.now();

    const onPointerMove = (e: PointerEvent) => {
      if (coarse || e.pointerType === "touch") return;
      const el = rootRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.34;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);

      const eyeTravel = Math.min(2.4, dist / 58);
      target.ex = Math.cos(angle) * eyeTravel;
      target.ey = Math.sin(angle) * eyeTravel * 0.68;
      target.headRot = Math.max(-7, Math.min(7, dx / 85));
      target.headX = Math.max(-2.1, Math.min(2.1, dx / 130));
      target.headY = Math.max(-1.5, Math.min(1.5, dy / 140));
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let rafId = 0;
    const tick = (now: number) => {
      if (document.hidden) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const elapsed = (now - startTime) * 0.001;

      if (bouncingRef.current) {
        target.armRot = -128 + Math.sin(elapsed * 14) * 18;
      } else if (hoveredRef.current) {
        target.armRot = -120 + Math.sin(elapsed * 9) * 14;
      } else {
        target.armRot = 10 + Math.sin(elapsed * 1.9) * 2.4;
      }

      cur.ex += (target.ex - cur.ex) * 0.2;
      cur.ey += (target.ey - cur.ey) * 0.2;
      cur.headRot += (target.headRot - cur.headRot) * 0.14;
      cur.headX += (target.headX - cur.headX) * 0.14;
      cur.headY += (target.headY - cur.headY) * 0.14;
      cur.armRot += (target.armRot - cur.armRot) * 0.2;

      const kickScale = hoveredRef.current || bouncingRef.current ? 1.85 : 1;
      const leftKick = Math.sin(elapsed * 2.5) * 6.2 * kickScale;
      const rightKick = Math.sin(elapsed * 2.5 + Math.PI) * 6.2 * kickScale;

      headGroupRef.current?.setAttribute(
        "transform",
        `translate(${cur.headX.toFixed(2)}, ${cur.headY.toFixed(2)}) rotate(${cur.headRot.toFixed(2)}, 60, 38)`
      );
      const irisTx = `translate(${cur.ex.toFixed(2)}, ${cur.ey.toFixed(2)})`;
      leftIrisRef.current?.setAttribute("transform", irisTx);
      rightIrisRef.current?.setAttribute("transform", irisTx);
      leftLegRef.current?.setAttribute("transform", `translate(47, 86) rotate(${leftKick.toFixed(2)})`);
      rightLegRef.current?.setAttribute("transform", `translate(73, 86) rotate(${rightKick.toFixed(2)})`);
      waveArmRef.current?.setAttribute("transform", `translate(79, 63) rotate(${cur.armRot.toFixed(2)})`);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  const handleClick = () => {
    setBouncing(true);
    setTipIdx((prev) => (prev === null ? 0 : (prev + 1) % MINI_NOTES.length));
    setTimeout(() => setBouncing(false), 950);
    if (tipTimerRef.current) clearTimeout(tipTimerRef.current);
    tipTimerRef.current = setTimeout(() => setTipIdx(null), 2600);
  };

  const bubbleText = tipIdx !== null ? MINI_NOTES[tipIdx] : hovered ? "Hii! ✦" : null;

  return (
    <div ref={rootRef} className={`pointer-events-none select-none ${className}`}>
      <div className="relative flex flex-col items-center">
        {/* Micro Speech Pill when hovered or clicked */}
        <AnimatePresence mode="wait">
          {bubbleText && (
            <motion.div
              key={bubbleText}
              initial={{ opacity: 0, y: 4, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 2, scale: 0.92 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-none absolute -left-24 top-2 z-30 whitespace-nowrap rounded-full border border-[#E6D3B8]/35 bg-[#190F2D]/95 px-2.5 py-0.5 font-heading text-[10px] font-bold text-[#FAF5EE] shadow-lg backdrop-blur-md"
            >
              {bubbleText}
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          type="button"
          onClick={handleClick}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setHovered(true)}
          onBlur={() => setHovered(false)}
          animate={bouncing ? { y: [0, -7, 0, -3, 0] } : { y: [0, -1.4, 0] }}
          transition={bouncing ? { duration: 0.55 } : { duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
          aria-label="Cute character sitting on the 3D navbar"
          title="Say hi!"
          className="pointer-events-auto relative cursor-pointer overflow-visible focus:outline-none"
        >
          <svg
            width="72"
            height="76"
            viewBox="0 0 120 124"
            fill="none"
            className="overflow-visible drop-shadow-[0_12px_16px_rgba(6,2,18,0.65)]"
          >
            <defs>
              {/* Subsurface-lit realistic skin gradients */}
              <radialGradient id={`${uid}-skin`} cx="44%" cy="32%" r="66%">
                <stop offset="0%" stopColor="#FFF0E5" />
                <stop offset="46%" stopColor="#FAD0B8" />
                <stop offset="82%" stopColor="#E6A687" />
                <stop offset="100%" stopColor="#CC8264" />
              </radialGradient>
              <linearGradient id={`${uid}-neck`} x1="60" y1="50" x2="60" y2="62" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#C97E62" />
                <stop offset="100%" stopColor="#F1BA9E" />
              </linearGradient>

              {/* Soft diffused blush & ambient shadows */}
              <filter id={`${uid}-softBlur`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="2.2" />
              </filter>

              {/* Rich volumetric chestnut hair */}
              <radialGradient id={`${uid}-hair`} cx="38%" cy="18%" r="76%">
                <stop offset="0%" stopColor="#7C503C" />
                <stop offset="38%" stopColor="#4F2D1F" />
                <stop offset="78%" stopColor="#2F1911" />
                <stop offset="100%" stopColor="#1B0D08" />
              </radialGradient>
              <linearGradient id={`${uid}-hairShine`} x1="36" y1="14" x2="84" y2="30" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#D7A78B" stopOpacity="0.05" />
                <stop offset="45%" stopColor="#F2C8AC" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#D7A78B" stopOpacity="0.04" />
              </linearGradient>

              {/* Plush knit royal-purple hoodie & sleeves */}
              <radialGradient id={`${uid}-hoodie`} cx="40%" cy="22%" r="80%">
                <stop offset="0%" stopColor="#C084FC" />
                <stop offset="42%" stopColor="#8B5CF6" />
                <stop offset="78%" stopColor="#6D28D9" />
                <stop offset="100%" stopColor="#431685" />
              </radialGradient>
              <linearGradient id={`${uid}-sleeve`} x1="-5" y1="0" x2="6" y2="20" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#B472FA" />
                <stop offset="55%" stopColor="#7C3AED" />
                <stop offset="100%" stopColor="#4C1D95" />
              </linearGradient>

              {/* Woven warm champagne-beige scarf */}
              <linearGradient id={`${uid}-scarf`} x1="38" y1="56" x2="82" y2="74" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFF7EC" />
                <stop offset="55%" stopColor="#E6D3B8" />
                <stop offset="100%" stopColor="#BA9B74" />
              </linearGradient>

              {/* Realistic indigo denim jeans */}
              <linearGradient id={`${uid}-denim`} x1="-6" y1="0" x2="6" y2="18" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#3B4E6B" />
                <stop offset="55%" stopColor="#243147" />
                <stop offset="100%" stopColor="#131B2B" />
              </linearGradient>

              {/* Realistic sclera shading + multi-ring iris */}
              <linearGradient id={`${uid}-sclera`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#D6D3E0" />
                <stop offset="28%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#F4F2F8" />
              </linearGradient>
              <radialGradient id={`${uid}-iris`} cx="45%" cy="40%" r="60%">
                <stop offset="0%" stopColor="#A78BFA" />
                <stop offset="48%" stopColor="#5B3699" />
                <stop offset="82%" stopColor="#2B1254" />
                <stop offset="100%" stopColor="#16082E" />
              </radialGradient>

              {/* Almond eye clip paths so tracking irises stay realistically framed */}
              <clipPath id={`${uid}-leftEyeClip`}>
                <path d="M43.2 38.2 C44.8 33.4, 53.2 33.4, 54.8 38.2 C53.4 42.6, 44.8 42.8, 43.2 38.2 Z" />
              </clipPath>
              <clipPath id={`${uid}-rightEyeClip`}>
                <path d="M65.2 38.2 C66.8 33.4, 75.2 33.4, 76.8 38.2 C75.2 42.8, 66.6 42.6, 65.2 38.2 Z" />
              </clipPath>
            </defs>

            {/* Seated ambient occlusion contact shadow resting directly on the 3D navbar bezel */}
            <ellipse
              cx="60"
              cy="91.5"
              rx="25"
              ry="4.8"
              fill={iceTheme ? "rgba(44, 20, 78, 0.28)" : "rgba(3, 1, 12, 0.78)"}
              filter={`url(#${uid}-softBlur)`}
            />

            {/* Dangling Realistic Denim Legs & Layered White/Purple Sneakers */}
            <g ref={leftLegRef} transform="translate(47, 86) rotate(0)">
              {/* Denim pant leg + subtle knee highlight + cuff */}
              <rect x="-5.5" y="-2" width="11" height="17.5" rx="5.2" fill={`url(#${uid}-denim)`} />
              <ellipse cx="-1" cy="5.5" rx="2.2" ry="4.5" fill="rgba(255,255,255,0.08)" />
              <rect x="-5.8" y="12.5" width="11.6" height="3.2" rx="1.4" fill="#1E293B" />
              {/* Sculpted white sneaker with shadow, laces & purple sole */}
              <path
                d="M-7.5 14.8 C-7.5 11.4, 6.2 11.4, 6.2 15.2 L6.2 19.2 C6.2 21.4, 3.8 22.4, -2.2 22.4 C-6.4 22.4, -7.5 20.6, -7.5 17.8 Z"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="0.9"
              />
              <path d="M-3.5 14.5 L2.2 14.5 M-3.2 16.5 L2.4 16.5" stroke="#94A3B8" strokeWidth="0.85" strokeLinecap="round" />
              <path d="M-7.2 19.6 C-3 20.8, 2.5 20.8, 6.2 19.5 L6.2 21.3 C2.5 22.6, -3 22.6, -7.2 21.2 Z" fill="#9333EA" />
            </g>

            <g ref={rightLegRef} transform="translate(73, 86) rotate(0)">
              <rect x="-5.5" y="-2" width="11" height="17.5" rx="5.2" fill={`url(#${uid}-denim)`} />
              <ellipse cx="1" cy="5.5" rx="2.2" ry="4.5" fill="rgba(255,255,255,0.08)" />
              <rect x="-5.8" y="12.5" width="11.6" height="3.2" rx="1.4" fill="#1E293B" />
              <path
                d="M-6.2 15.2 C-6.2 11.4, 7.5 11.4, 7.5 14.8 L7.5 17.8 C7.5 20.6, 6.4 22.4, 2.2 22.4 C-3.8 22.4, -6.2 21.4, -6.2 19.2 Z"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="0.9"
              />
              <path d="M-2.2 14.5 L3.5 14.5 M-2.4 16.5 L3.2 16.5" stroke="#94A3B8" strokeWidth="0.85" strokeLinecap="round" />
              <path d="M-6.2 19.5 C-2.5 20.8, 3 20.8, 7.2 19.6 L7.2 21.2 C3 22.6, -2.5 22.6, -6.2 21.3 Z" fill="#9333EA" />
            </g>

            {/* Seated Plush Hoodie Torso + Articulated Hands + Knit Scarf */}
            <g>
              {/* Left Arm resting naturally on the navbar ledge */}
              <g transform="translate(40, 63) rotate(13)">
                <rect x="-4.8" y="0" width="9.6" height="17.5" rx="4.8" fill={`url(#${uid}-sleeve)`} />
                <rect x="-5" y="13.8" width="10" height="3.2" rx="1.6" fill="#5B21B6" />
                {/* Realistic sculpted palm + fingers */}
                <ellipse cx="0" cy="19.2" rx="4.3" ry="3.7" fill={`url(#${uid}-skin)`} />
                <ellipse cx="-2.6" cy="18.2" rx="1.3" ry="2.2" transform="rotate(-18 -2.6 18.2)" fill={`url(#${uid}-skin)`} />
              </g>

              {/* Right Arm (raises smoothly to wave hi on hover/click!) */}
              <g ref={waveArmRef} transform="translate(79, 63) rotate(10)">
                <rect x="-4.8" y="0" width="9.6" height="17.5" rx="4.8" fill={`url(#${uid}-sleeve)`} />
                <rect x="-5" y="13.8" width="10" height="3.2" rx="1.6" fill="#5B21B6" />
                <ellipse cx="0" cy="19.2" rx="4.3" ry="3.7" fill={`url(#${uid}-skin)`} />
                <ellipse cx="3.3" cy="18.2" rx="1.5" ry="2.4" transform="rotate(24 3.3 18.2)" fill={`url(#${uid}-skin)`} />
                <path d="M-1.5 20.4 L-1.5 22.4 M0.4 20.8 L0.4 22.8 M2.1 20.3 L2.1 22.2" stroke="#D18A6E" strokeWidth="0.7" strokeLinecap="round" />
              </g>

              {/* Back Hood Rim Fold */}
              <path
                d="M38 61 C42 52, 78 52, 82 61 C76 66, 44 66, 38 61 Z"
                fill="#5B21B6"
              />

              {/* Seated Hoodie Torso with natural waist shading */}
              <path
                d="M39 62 C39 54.5, 81 54.5, 81 62 L83 86 C83 91.5, 72 92.5, 60 92.5 C48 92.5, 37 91.5, 37 86 Z"
                fill={`url(#${uid}-hoodie)`}
              />
              {/* Soft hoodie chest crease & kangaroo pocket */}
              <path
                d="M47.5 75.5 L72.5 75.5 L74.5 84.5 C68 85.5, 52 85.5, 45.5 84.5 Z"
                fill="rgba(30, 10, 62, 0.22)"
                stroke="rgba(250, 242, 228, 0.2)"
                strokeWidth="0.8"
              />
              {/* Hoodie Drawstrings with champagne aglets */}
              <path d="M53 64 C52.5 70, 52.2 73, 52.5 76" stroke="#E9D5FF" strokeWidth="1.25" strokeLinecap="round" fill="none" />
              <path d="M65 64 C65.4 70, 65.6 73, 65.3 76" stroke="#E9D5FF" strokeWidth="1.25" strokeLinecap="round" fill="none" />
              <rect x="51.7" y="75.2" width="1.6" height="2.6" rx="0.6" fill="#E6D3B8" />
              <rect x="64.5" y="75.2" width="1.6" height="2.6" rx="0.6" fill="#E6D3B8" />

              {/* Scarf cast shadow on hoodie */}
              <path d="M43 63 Q60 70 77 63" stroke="rgba(28,8,56,0.34)" strokeWidth="3.5" strokeLinecap="round" fill="none" />

              {/* Warm Champagne-Beige Cozy Knit Scarf */}
              <path
                d="M42 57.5 Q60 66.5 78 57.5 Q80 64 73.5 67.2 Q60 70.5 46.5 67.2 Q40 64 42 57.5 Z"
                fill={`url(#${uid}-scarf)`}
              />
              <path d="M46 61.5 Q60 66.5 74 61.5" stroke="rgba(146,115,78,0.28)" strokeWidth="0.9" fill="none" />
              <rect x="64.5" y="63" width="9" height="14.5" rx="3.2" fill={`url(#${uid}-scarf)`} />
              <path d="M67 65 L67 76 M71 65 L71 76" stroke="rgba(146,115,78,0.24)" strokeWidth="0.8" />
            </g>

            {/* Realistic Sculpted Head, Neck, Layered Hair & Expressive Clipped Eyes */}
            <g ref={headGroupRef} transform="translate(0, 0) rotate(0, 60, 38)">
              {/* Neck */}
              <rect x="54.5" y="50" width="11" height="10" rx="4.5" fill={`url(#${uid}-neck)`} />

              {/* Back hair silhouette & natural tapered side locks */}
              <path
                d="M36 39 C34 21, 44 10, 60 10 C76 10, 86 21, 84 39 C84 46, 80 50, 76 48 L44 48 C40 50, 36 46, 36 39 Z"
                fill={`url(#${uid}-hair)`}
              />

              {/* Realistic Sculpted Ears with inner cartilage shading */}
              <ellipse cx="37.5" cy="40.5" rx="4.4" ry="5.6" fill={`url(#${uid}-skin)`} />
              <path d="M36.4 38.2 C38.5 39, 38.6 42.2, 36.8 42.8" stroke="#C98063" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.65" />
              <ellipse cx="82.5" cy="40.5" rx="4.4" ry="5.6" fill={`url(#${uid}-skin)`} />
              <path d="M83.6 38.2 C81.5 39, 81.4 42.2, 83.2 42.8" stroke="#C98063" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.65" />

              {/* Natural Tapered Human Face Contour (Oval + Soft Chin) */}
              <path
                d="M39 36 C39 21.5, 48.5 16.5, 60 16.5 C71.5 16.5, 81 21.5, 81 36 C81 48.5, 71 57.2, 60 57.6 C49 57.2, 39 48.5, 39 36 Z"
                fill={`url(#${uid}-skin)`}
              />

              {/* Soft Natural Rosy Cheek Subsurface Glow */}
              <ellipse cx="45.5" cy="44.8" rx="5.2" ry="3" fill="#F2848E" opacity="0.34" filter={`url(#${uid}-softBlur)`} />
              <ellipse cx="74.5" cy="44.8" rx="5.2" ry="3" fill="#F2848E" opacity="0.34" filter={`url(#${uid}-softBlur)`} />

              {/* Sculpted Nose with bridge light & subtle shadow */}
              <path d="M60 38.2 L60 42.2" stroke="rgba(255,244,236,0.55)" strokeWidth="1.4" strokeLinecap="round" />
              <path d="M58.1 43.1 Q60 44.6 61.9 43.1" stroke="#C97E61" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.72" />

              {/* Expressive Realistic Almond Eyes with Sclera Shadow & Clipped Cursor-Tracking Irises */}
              {blinking ? (
                <>
                  <path d="M43.5 38.5 Q49 42.2 54.5 38.5" stroke="#28150E" strokeWidth="2.1" strokeLinecap="round" fill="none" />
                  <path d="M65.5 38.5 Q71 42.2 76.5 38.5" stroke="#28150E" strokeWidth="2.1" strokeLinecap="round" fill="none" />
                </>
              ) : (
                <>
                  {/* Left Eye */}
                  <g>
                    <path
                      d="M43.2 38.2 C44.8 33.4, 53.2 33.4, 54.8 38.2 C53.4 42.6, 44.8 42.8, 43.2 38.2 Z"
                      fill={`url(#${uid}-sclera)`}
                    />
                    <g clipPath={`url(#${uid}-leftEyeClip)`}>
                      <g ref={leftIrisRef} transform="translate(0, 0)">
                        <circle cx="49.2" cy="38.2" r="4.1" fill={`url(#${uid}-iris)`} />
                        <circle cx="49.2" cy="38.2" r="2.0" fill="#110624" />
                        <ellipse cx="49.2" cy="40.2" rx="2.4" ry="1.0" fill="#C4B5FD" opacity="0.35" />
                        <circle cx="47.6" cy="36.5" r="1.35" fill="#FFFFFF" />
                        <circle cx="50.8" cy="39.7" r="0.6" fill="#FFFFFF" opacity="0.88" />
                      </g>
                    </g>
                    {/* Upper lash line & eyelid crease */}
                    <path d="M42.8 37.8 C44.6 32.8, 53.4 32.8, 55.2 37.8" stroke="#24130D" strokeWidth="1.9" strokeLinecap="round" fill="none" />
                    <path d="M44.5 33.0 Q49.2 30.8 53.8 33.1" stroke="#C58166" strokeWidth="0.85" strokeLinecap="round" fill="none" opacity="0.65" />
                  </g>

                  {/* Right Eye */}
                  <g>
                    <path
                      d="M65.2 38.2 C66.8 33.4, 75.2 33.4, 76.8 38.2 C75.2 42.8, 66.6 42.6, 65.2 38.2 Z"
                      fill={`url(#${uid}-sclera)`}
                    />
                    <g clipPath={`url(#${uid}-rightEyeClip)`}>
                      <g ref={rightIrisRef} transform="translate(0, 0)">
                        <circle cx="70.8" cy="38.2" r="4.1" fill={`url(#${uid}-iris)`} />
                        <circle cx="70.8" cy="38.2" r="2.0" fill="#110624" />
                        <ellipse cx="70.8" cy="40.2" rx="2.4" ry="1.0" fill="#C4B5FD" opacity="0.35" />
                        <circle cx="69.2" cy="36.5" r="1.35" fill="#FFFFFF" />
                        <circle cx="72.4" cy="39.7" r="0.6" fill="#FFFFFF" opacity="0.88" />
                      </g>
                    </g>
                    <path d="M64.8 37.8 C66.6 32.8, 75.4 32.8, 77.2 37.8" stroke="#24130D" strokeWidth="1.9" strokeLinecap="round" fill="none" />
                    <path d="M66.2 33.1 Q70.8 30.8 75.5 33.0" stroke="#C58166" strokeWidth="0.85" strokeLinecap="round" fill="none" opacity="0.65" />
                  </g>
                </>
              )}

              {/* Natural Tapered Eyebrows */}
              <path d="M43.5 30.6 Q49 28.0 54.6 30.0" stroke="#361E14" strokeWidth="1.85" strokeLinecap="round" fill="none" />
              <path d="M65.4 30.0 Q71 28.0 76.5 30.6" stroke="#361E14" strokeWidth="1.85" strokeLinecap="round" fill="none" />

              {/* Warm Natural Smile with subtle lip shading */}
              {hovered || bouncing ? (
                <g>
                  <path d="M53.8 48.2 Q60 54.4 66.2 48.2 Q60 49.4 53.8 48.2 Z" fill="#9A483E" />
                  <path d="M55.2 48.7 Q60 50.6 64.8 48.7" stroke="#FFF7F2" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                </g>
              ) : (
                <g>
                  <path d="M54.8 48.8 Q60 52.4 65.2 48.8" stroke="#9B4D42" strokeWidth="1.8" strokeLinecap="round" fill="none" />
                  <path d="M57.6 52.3 Q60 53.2 62.4 52.3" stroke="#D1886E" strokeWidth="0.8" strokeLinecap="round" fill="none" opacity="0.6" />
                </g>
              )}

              {/* Volumetric Layered Hair Crown, Natural Tousled Bangs & Glossy Strands */}
              <path
                d="M36.5 35.5 C36 16, 47 9.5, 60.5 9.8 C74 10, 84 16.5, 83.5 35.5 C79.5 27, 73 23.5, 66.5 27 C62 21, 55.5 20.8, 50.5 27.2 C45.5 23, 40 26.5, 36.5 35.5 Z"
                fill={`url(#${uid}-hair)`}
              />
              {/* Secondary overlapping tousled strands for realistic hair depth */}
              <path
                d="M47 13.5 C54 11, 63 14.5, 67 23 C61 19, 53 19.5, 47 25 C46 19.5, 45.5 15.5, 47 13.5 Z"
                fill="#5A3424"
                opacity="0.7"
              />
              <path
                d="M55 10.5 C63 8.5, 72 13, 76 22 C70 18.5, 63 18.5, 58 23.5 C56.5 17.5, 54.5 13, 55 10.5 Z"
                fill="#3E2116"
                opacity="0.72"
              />
              {/* Soft Realistic Hair Specular Rim */}
              <path
                d="M43.5 19.2 Q59 12.8 75 19.6"
                stroke={`url(#${uid}-hairShine)`}
                strokeWidth="3.2"
                strokeLinecap="round"
                fill="none"
              />
              {/* Subtle Champagne Hairpin Accent */}
              <rect x="70" y="21.5" width="7.2" height="2.2" rx="1.1" transform="rotate(18 70 21.5)" fill="#E6D3B8" />
            </g>
          </svg>
        </motion.button>
      </div>
    </div>
  );
}
