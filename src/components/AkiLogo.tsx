"use client";

import React, { useId } from "react";
import { AKI_PATHS, AkiLogoTone, AkiLogoVariant } from "@/lib/brand-svg";

interface AkiLogoProps {
  variant?: AkiLogoVariant;
  tone?: AkiLogoTone;
  size?: number;
  animated?: boolean;
  showTagline?: boolean;
  className?: string;
}

export function AkiLogo({
  variant = "primary",
  tone = "dark",
  size = 40,
  animated = false,
  showTagline = true,
  className = "",
}: AkiLogoProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `aki-grad-${uid}`;
  const beaconId = `aki-beacon-${uid}`;
  const sheenId = `aki-sheen-${uid}`;
  const bgId = `aki-bg-${uid}`;

  const isMonoWhite = tone === "mono-white";
  const isMonoBlack = tone === "mono-black";
  const isLight = tone === "light";

  const primaryFill = isMonoWhite
    ? "#FFFFFF"
    : isMonoBlack
      ? "#1E152A"
      : `url(#${gradId})`;

  const kFill = isMonoWhite
    ? "#FFFFFF"
    : isMonoBlack
      ? "#1E152A"
      : isLight
        ? "#7C3AED"
        : "#A855F7";

  const beaconFill = isMonoWhite
    ? "#FFFFFF"
    : isMonoBlack
      ? "#1E152A"
      : `url(#${beaconId})`;

  const wordmarkColor = isMonoWhite
    ? "text-white"
    : isMonoBlack
      ? "text-[#1E152A]"
      : isLight
        ? "text-[#1E152A]"
        : "text-[var(--text-primary)]";

  const subColor = isMonoWhite
    ? "text-white/75"
    : isMonoBlack
      ? "text-[#5B4B6E]"
      : isLight
        ? "text-[#5B4B6E]"
        : "text-[var(--text-secondary)]";

  const renderGlyph = (glyphSize: number, framed: boolean) => {
    const isFavicon = variant === "favicon";

    if (!isMonoWhite && !isMonoBlack) {
      return (
        <div
          className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden rounded-full ${
            animated ? "aki-anim-beacon" : ""
          }`}
          style={{
            width: glyphSize,
            height: glyphSize,
            boxShadow: framed
              ? isLight
                ? "0 4px 14px rgba(109, 40, 217, 0.22)"
                : "0 0 18px rgba(139, 92, 246, 0.34)"
              : undefined,
          }}
        >
          {/* Official AI Ka Istemaal Crest Logo */}
          <img
            src="/brand/aki-official-logo.png"
            alt="AI Ka Istemaal official logo"
            width={glyphSize}
            height={glyphSize}
            className="h-full w-full rounded-full object-cover select-none"
            draggable={false}
          />
          {animated && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-[#A855F7]/50"
            />
          )}
        </div>
      );
    }

    return (
      <div
        className="relative inline-flex items-center justify-center shrink-0 overflow-hidden"
        style={{
          width: glyphSize,
          height: glyphSize,
          borderRadius: framed ? Math.round(glyphSize * 0.24) : 0,
        }}
      >
        {animated && framed && !isMonoWhite && !isMonoBlack && (
          <div
            className="pointer-events-none absolute inset-0 aki-anim-glow"
            style={{
              background:
                "radial-gradient(circle at 35% 25%, rgba(108,140,255,0.28), rgba(139,108,255,0.12) 55%, transparent 75%)",
            }}
          />
        )}

        <svg
          width={glyphSize}
          height={glyphSize}
          viewBox="0 0 64 64"
          fill="none"
          aria-label="AKI Monogram"
          className="relative z-10"
        >
          <defs>
            <linearGradient id={gradId} x1="6" y1="12" x2="58" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={isLight ? "#1E152A" : "#FAF5EE"} />
              <stop offset="55%" stopColor={isLight ? "#6D28D9" : "#C084FC"} />
              <stop offset="100%" stopColor={isLight ? "#7C3AED" : "#A855F7"} />
            </linearGradient>
            <linearGradient id={beaconId} x1="52.8" y1="12" x2="58" y2="20" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={isLight ? "#A855F7" : "#E6D3B8"} />
              <stop offset="100%" stopColor={isLight ? "#7C3AED" : "#C084FC"} />
            </linearGradient>
            <linearGradient id={bgId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={isLight ? "#F5EFE6" : "#151026"} />
              <stop offset="100%" stopColor={isLight ? "#EDE3D4" : "#090612"} />
            </linearGradient>
            <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="50%" stopColor="#E6D3B8" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>

          {framed && (
            <rect
              x="1.5"
              y="1.5"
              width="61"
              height="61"
              rx="15"
              fill={
                isMonoWhite
                  ? "rgba(255,255,255,0.08)"
                  : isMonoBlack
                    ? "rgba(7,9,15,0.06)"
                    : `url(#${bgId})`
              }
              stroke={
                isMonoWhite
                  ? "rgba(255,255,255,0.35)"
                  : isMonoBlack
                    ? "rgba(7,9,15,0.22)"
                    : isLight
                      ? "rgba(11,16,25,0.12)"
                      : "rgba(108,140,255,0.28)"
              }
              strokeWidth="1.2"
            />
          )}

          <g transform={framed ? (isFavicon ? "translate(6,6) scale(0.81)" : "translate(7,7) scale(0.78)") : undefined}>
            <path d={AKI_PATHS.aBlade} fill={primaryFill} className={animated ? "aki-anim-seg-1" : ""} />
            <path d={AKI_PATHS.aCrossbar} fill={primaryFill} className={animated ? "aki-anim-seg-2" : ""} />
            <path d={AKI_PATHS.akSpine} fill={primaryFill} className={animated ? "aki-anim-seg-3" : ""} />
            <path d={AKI_PATHS.kChevron} fill={kFill} className={animated ? "aki-anim-seg-4" : ""} />
            <path d={AKI_PATHS.iShaft} fill={primaryFill} className={animated ? "aki-anim-seg-5" : ""} />
            <path d={AKI_PATHS.iBeacon} fill={beaconFill} className={animated ? "aki-anim-beacon" : ""} />
          </g>

          {animated && (
            <rect
              x="-24"
              y="0"
              width="20"
              height="64"
              fill={`url(#${sheenId})`}
              className="aki-anim-sheen pointer-events-none"
            />
          )}
        </svg>
      </div>
    );
  };

  if (variant === "compact") {
    return <span className={`inline-flex items-center ${className}`}>{renderGlyph(size, false)}</span>;
  }

  if (variant === "app-icon" || variant === "favicon") {
    return <span className={`inline-flex items-center ${className}`}>{renderGlyph(size, true)}</span>;
  }

  // Primary: AKI Monogram + AI Ka Istemaal Wordmark
  const fontSize = Math.max(15, Math.round(size * 0.44));
  const subFontSize = Math.max(9, Math.round(size * 0.22));

  return (
    <div className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap ${className}`}>
      {renderGlyph(size, true)}
      <div className={`flex flex-col leading-none ${animated ? "aki-anim-wordmark" : ""}`}>
        <span
          className={`font-heading font-bold tracking-tight whitespace-nowrap ${wordmarkColor}`}
          style={{ fontSize: `${fontSize}px`, lineHeight: 1.08 }}
        >
          AI Ka Istemaal
        </span>
        {showTagline && (
          <span
            className={`font-mono-tech uppercase tracking-[0.2em] mt-1 ${subColor}`}
            style={{ fontSize: `${subFontSize}px` }}
          >
            AKI // Command OS
          </span>
        )}
      </div>
    </div>
  );
}
