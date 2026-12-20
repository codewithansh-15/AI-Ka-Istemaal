export type AkiLogoVariant = "primary" | "compact" | "app-icon" | "favicon";
export type AkiLogoTone = "dark" | "light" | "mono-white" | "mono-black";

export interface BrandAssetSpec {
  id: string;
  label: string;
  description: string;
  variant: AkiLogoVariant;
  tone: AkiLogoTone;
  svgFile: string;
  pngFile: string;
  width: number;
  height: number;
}

export const BRAND_ASSETS: BrandAssetSpec[] = [
  {
    id: "primary-dark",
    label: "Primary Logo (Dark)",
    description: "AKI geometric monogram paired with the AI Ka Istemaal wordmark for dark command surfaces.",
    variant: "primary",
    tone: "dark",
    svgFile: "/brand/aki-primary-dark.svg",
    pngFile: "/brand/aki-primary-dark.png",
    width: 360,
    height: 80,
  },
  {
    id: "primary-light",
    label: "Primary Logo (Light)",
    description: "High-contrast midnight ink variant engineered for light documents, exports, and print.",
    variant: "primary",
    tone: "light",
    svgFile: "/brand/aki-primary-light.svg",
    pngFile: "/brand/aki-primary-light.png",
    width: 360,
    height: 80,
  },
  {
    id: "compact-dark",
    label: "Compact Monogram (Dark)",
    description: "Standalone A+K+I architectural symbol for docks, headers, and badges.",
    variant: "compact",
    tone: "dark",
    svgFile: "/brand/aki-compact-dark.svg",
    pngFile: "/brand/aki-compact-dark.png",
    width: 256,
    height: 256,
  },
  {
    id: "compact-light",
    label: "Compact Monogram (Light)",
    description: "Standalone A+K+I symbol tuned for bright surfaces.",
    variant: "compact",
    tone: "light",
    svgFile: "/brand/aki-compact-light.svg",
    pngFile: "/brand/aki-compact-light.png",
    width: 256,
    height: 256,
  },
  {
    id: "app-icon",
    label: "App Icon",
    description: "Rounded-square dark-glass OS launcher icon with ambient midnight-blue glow.",
    variant: "app-icon",
    tone: "dark",
    svgFile: "/brand/aki-app-icon.svg",
    pngFile: "/brand/aki-app-icon.png",
    width: 512,
    height: 512,
  },
  {
    id: "favicon",
    label: "Favicon",
    description: "Simplified high-legibility A+K+I glyph optimized for 16px and 32px browser tabs.",
    variant: "favicon",
    tone: "dark",
    svgFile: "/brand/aki-favicon.svg",
    pngFile: "/brand/aki-favicon-32.png",
    width: 64,
    height: 64,
  },
  {
    id: "mono-white",
    label: "White Monochrome",
    description: "Pure #FFFFFF single-color vector emblem for overlays and dark media.",
    variant: "compact",
    tone: "mono-white",
    svgFile: "/brand/aki-mono-white.svg",
    pngFile: "/brand/aki-mono-white.png",
    width: 256,
    height: 256,
  },
  {
    id: "mono-black",
    label: "Black Monochrome",
    description: "Pure #07090F single-color vector emblem for stamps, monochrome print, and light media.",
    variant: "compact",
    tone: "mono-black",
    svgFile: "/brand/aki-mono-black.svg",
    pngFile: "/brand/aki-mono-black.png",
    width: 256,
    height: 256,
  },
];

interface Palette {
  primaryFill: string;
  secondaryFill: string;
  accentFill: string;
  wordmarkFill: string;
  submarkFill: string;
  useGradient: boolean;
}

function getTonePalette(tone: AkiLogoTone): Palette {
  switch (tone) {
    case "mono-white":
      return {
        primaryFill: "#FFFFFF",
        secondaryFill: "#FFFFFF",
        accentFill: "#FFFFFF",
        wordmarkFill: "#FFFFFF",
        submarkFill: "rgba(255,255,255,0.72)",
        useGradient: false,
      };
    case "mono-black":
      return {
        primaryFill: "#07090F",
        secondaryFill: "#07090F",
        accentFill: "#07090F",
        wordmarkFill: "#07090F",
        submarkFill: "#334155",
        useGradient: false,
      };
    case "light":
      return {
        primaryFill: "#0B1019",
        secondaryFill: "#33478F",
        accentFill: "#4F46E5",
        wordmarkFill: "#0B1019",
        submarkFill: "#475569",
        useGradient: true,
      };
    case "dark":
    default:
      return {
        primaryFill: "#F4F6FC",
        secondaryFill: "#6C8CFF",
        accentFill: "#63D9E8",
        wordmarkFill: "#F4F6FC",
        submarkFill: "#939FB3",
        useGradient: true,
      };
  }
}

/**
 * Geometric A + K + I monogram paths on a 64x64 architectural grid.
 * - A: left ascending blade + precision notched crossbar + shared vertical spine
 * - K: shared vertical spine + negative-space-separated upper/lower chevron
 * - I: right vertical pillar + detached chamfered apex beacon
 */
export const AKI_PATHS = {
  // Left diagonal blade of A: bottom-left (6,52) -> apex (21.2,12) -> (26.8,12) -> (12.2,52)
  aBlade: "M6 52 L21.2 12 L26.8 12 L12.2 52 Z",
  // Precision crossbar of A with clean 2.2px negative-space gap before the central spine (x=26.2)
  aCrossbar: "M14.8 35.5 L24.2 35.5 L24.2 40.8 L12.8 40.8 Z",
  // Shared vertical architectural spine (right leg of A + vertical stem of K)
  akSpine: "M26.2 18.2 L31.8 12 L31.8 52 L26.2 52 Z",
  // Upper & lower K chevron separated by 2.4px negative space from the shared spine
  kChevron: "M34.2 32 L44.2 12 L50.4 12 L39.6 32 L50.4 52 L44.2 52 Z",
  // Right I pillar shaft
  iShaft: "M52.8 22.5 L58 22.5 L58 52 L52.8 52 Z",
  // Right I precision chamfered apex beacon
  iBeacon: "M52.8 12 L58 12 L58 16.5 L54.8 19 L52.8 19 Z",
};

export function renderAkiSymbolSvg(options: {
  variant: AkiLogoVariant;
  tone: AkiLogoTone;
  size?: number;
  withBackground?: boolean;
}): string {
  const { variant, tone, size = 256, withBackground = false } = options;
  const p = getTonePalette(tone);
  const gradId = `aki-grad-${tone}-${variant}`;
  const beaconGradId = `aki-beacon-${tone}-${variant}`;
  const bgGradId = `aki-bg-${tone}-${variant}`;
  const glowId = `aki-glow-${tone}-${variant}`;

  const strokePrimary = p.useGradient ? `url(#${gradId})` : p.primaryFill;
  const beaconFill = p.useGradient ? `url(#${beaconGradId})` : p.accentFill;

  const defs = `
  <defs>
    <linearGradient id="${gradId}" x1="7" y1="12" x2="59" y2="52" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${tone === "light" ? "#0B1019" : "#F4F6FC"}" />
      <stop offset="55%" stop-color="${tone === "light" ? "#293E7A" : "#C7D6FF"}" />
      <stop offset="100%" stop-color="${tone === "light" ? "#5468FF" : "#6C8CFF"}" />
    </linearGradient>
    <linearGradient id="${beaconGradId}" x1="53.8" y1="12" x2="59" y2="52" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${tone === "light" ? "#6C8CFF" : "#63D9E8"}" />
      <stop offset="100%" stop-color="${tone === "light" ? "#4F46E5" : "#8B6CFF"}" />
    </linearGradient>
    <linearGradient id="${bgGradId}" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#131C2B" />
      <stop offset="55%" stop-color="#0B1019" />
      <stop offset="100%" stop-color="#07090F" />
    </linearGradient>
    <radialGradient id="${glowId}" cx="50%" cy="22%" r="68%">
      <stop offset="0%" stop-color="#6C8CFF" stop-opacity="0.28" />
      <stop offset="60%" stop-color="#8B6CFF" stop-opacity="0.08" />
      <stop offset="100%" stop-color="#07090F" stop-opacity="0" />
    </radialGradient>
  </defs>`;

  if (variant === "primary") {
    const bgRect = withBackground
      ? `<rect width="360" height="80" rx="16" fill="${tone === "light" ? "#F4F6FC" : "#07090F"}" />`
      : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="80" viewBox="0 0 360 80" fill="none">
  ${defs}
  ${bgRect}
  <g transform="translate(8, 8)">
    <rect x="0" y="0" width="64" height="64" rx="16" fill="${tone === "light" ? "#E8EEF8" : "#0E1522"}" stroke="${tone === "light" ? "rgba(11,16,25,0.12)" : "rgba(255,255,255,0.1)"}" stroke-width="1.2" />
    <g transform="translate(7, 7) scale(0.78)">
      <path d="${AKI_PATHS.aBlade}" fill="${strokePrimary}" />
      <path d="${AKI_PATHS.aCrossbar}" fill="${strokePrimary}" />
      <path d="${AKI_PATHS.akSpine}" fill="${strokePrimary}" />
      <path d="${AKI_PATHS.kChevron}" fill="${tone === "mono-white" || tone === "mono-black" ? p.primaryFill : p.secondaryFill}" />
      <path d="${AKI_PATHS.iShaft}" fill="${strokePrimary}" />
      <path d="${AKI_PATHS.iBeacon}" fill="${beaconFill}" />
    </g>
  </g>
  <text x="88" y="39" font-family="'Space Grotesk', 'Inter', system-ui, sans-serif" font-size="23" font-weight="700" letter-spacing="-0.03em" fill="${p.wordmarkFill}">AI Ka Istemaal</text>
  <text x="89" y="57" font-family="'Geist Mono', ui-monospace, monospace" font-size="10.5" font-weight="500" letter-spacing="0.22em" fill="${p.submarkFill}">AKI // COMMAND OS</text>
</svg>`;
  }

  if (variant === "app-icon") {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none">
  ${defs}
  <rect x="2" y="2" width="60" height="60" rx="15" fill="url(#${bgGradId})" />
  <rect x="2" y="2" width="60" height="60" rx="15" fill="url(#${glowId})" />
  <rect x="2.5" y="2.5" width="59" height="59" rx="14.5" stroke="rgba(108,140,255,0.28)" stroke-width="1" />
  <g transform="translate(7, 7) scale(0.78)">
    <path d="${AKI_PATHS.aBlade}" fill="url(#${gradId})" />
    <path d="${AKI_PATHS.aCrossbar}" fill="url(#${gradId})" />
    <path d="${AKI_PATHS.akSpine}" fill="url(#${gradId})" />
    <path d="${AKI_PATHS.kChevron}" fill="#6C8CFF" />
    <path d="${AKI_PATHS.iShaft}" fill="url(#${gradId})" />
    <path d="${AKI_PATHS.iBeacon}" fill="url(#${beaconGradId})" />
  </g>
</svg>`;
  }

  if (variant === "favicon") {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none">
  ${defs}
  <rect x="2" y="2" width="60" height="60" rx="14" fill="#0B1019" stroke="rgba(108,140,255,0.35)" stroke-width="1.5" />
  <g transform="translate(5.5, 5.5) scale(0.83)">
    <path d="M7 52 L22.2 12 L28.2 12 L13.8 52 Z" fill="#F4F6FC" />
    <path d="M15.4 35 L25.4 35 L25.4 41 L13.4 41 Z" fill="#F4F6FC" />
    <path d="M27.2 17 L33.2 12 L33.2 52 L27.2 52 Z" fill="#F4F6FC" />
    <path d="M35.5 32 L45.5 12 L52.2 12 L41.2 32 L52.2 52 L45.5 52 Z" fill="#6C8CFF" />
    <path d="M54 22.5 L59.5 22.5 L59.5 52 L54 52 Z" fill="#F4F6FC" />
    <path d="M54 12 L59.5 12 L59.5 19 L54 19 Z" fill="#63D9E8" />
  </g>
</svg>`;
  }

  // compact
  const bg = withBackground
    ? `<rect width="64" height="64" rx="14" fill="${tone === "light" ? "#F4F6FC" : "#07090F"}" />`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none">
  ${defs}
  ${bg}
  <path d="${AKI_PATHS.aBlade}" fill="${strokePrimary}" />
  <path d="${AKI_PATHS.aCrossbar}" fill="${strokePrimary}" />
  <path d="${AKI_PATHS.akSpine}" fill="${strokePrimary}" />
  <path d="${AKI_PATHS.kChevron}" fill="${tone === "mono-white" || tone === "mono-black" ? p.primaryFill : p.secondaryFill}" />
  <path d="${AKI_PATHS.iShaft}" fill="${strokePrimary}" />
  <path d="${AKI_PATHS.iBeacon}" fill="${beaconFill}" />
</svg>`;
}
