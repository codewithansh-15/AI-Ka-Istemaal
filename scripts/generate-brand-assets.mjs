import fs from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";

const AKI_PATHS = {
  aBlade: "M6 52 L21.2 12 L26.8 12 L12.2 52 Z",
  aCrossbar: "M14.8 35.5 L24.2 35.5 L24.2 40.8 L12.8 40.8 Z",
  akSpine: "M26.2 18.2 L31.8 12 L31.8 52 L26.2 52 Z",
  kChevron: "M34.2 32 L44.2 12 L50.4 12 L39.6 32 L50.4 52 L44.2 52 Z",
  iShaft: "M52.8 22.5 L58 22.5 L58 52 L52.8 52 Z",
  iBeacon: "M52.8 12 L58 12 L58 16.5 L54.8 19 L52.8 19 Z",
};

function getTonePalette(tone) {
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

function renderSvg({ variant, tone, size = 256, withBackground = false }) {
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
  <text x="88" y="39" font-family="Segoe UI, Arial, sans-serif" font-size="24" font-weight="700" letter-spacing="-0.5" fill="${p.wordmarkFill}">AI Ka Istemaal</text>
  <text x="89" y="57" font-family="Consolas, monospace" font-size="11" font-weight="600" letter-spacing="2.2" fill="${p.submarkFill}">AKI // COMMAND OS</text>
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

function writeAsset(outDir, name, svgContent, pngWidth) {
  const svgPath = path.join(outDir, `${name}.svg`);
  const pngPath = path.join(outDir, `${name}.png`);
  fs.writeFileSync(svgPath, svgContent, "utf8");
  const resvg = new Resvg(svgContent, {
    fitTo: { mode: "width", value: pngWidth },
  });
  const pngBuffer = resvg.render().asPng();
  fs.writeFileSync(pngPath, pngBuffer);
  return { svgPath, pngPath };
}

const root = process.cwd();
const brandDir = path.join(root, "public", "brand");
const appDir = path.join(root, "src", "app");
fs.mkdirSync(brandDir, { recursive: true });
fs.mkdirSync(appDir, { recursive: true });

const specs = [
  { name: "aki-primary-dark", variant: "primary", tone: "dark", size: 360, pngWidth: 720, withBackground: false },
  { name: "aki-primary-dark-bg", variant: "primary", tone: "dark", size: 360, pngWidth: 720, withBackground: true },
  { name: "aki-primary-light", variant: "primary", tone: "light", size: 360, pngWidth: 720, withBackground: false },
  { name: "aki-primary-light-bg", variant: "primary", tone: "light", size: 360, pngWidth: 720, withBackground: true },
  { name: "aki-compact-dark", variant: "compact", tone: "dark", size: 256, pngWidth: 512, withBackground: false },
  { name: "aki-compact-light", variant: "compact", tone: "light", size: 256, pngWidth: 512, withBackground: false },
  { name: "aki-mono-white", variant: "compact", tone: "mono-white", size: 256, pngWidth: 512, withBackground: false },
  { name: "aki-mono-black", variant: "compact", tone: "mono-black", size: 256, pngWidth: 512, withBackground: false },
  { name: "aki-app-icon", variant: "app-icon", tone: "dark", size: 512, pngWidth: 512, withBackground: false },
  { name: "aki-favicon", variant: "favicon", tone: "dark", size: 64, pngWidth: 64, withBackground: false },
];

for (const spec of specs) {
  const svg = renderSvg(spec);
  writeAsset(brandDir, spec.name, svg, spec.pngWidth);
}

// Generate 192x192 app icon and 32x32 / 16x16 favicons
const appIconSvg = renderSvg({ variant: "app-icon", tone: "dark", size: 192 });
fs.writeFileSync(
  path.join(brandDir, "aki-app-icon-192.png"),
  new Resvg(appIconSvg, { fitTo: { mode: "width", value: 192 } }).render().asPng()
);

const favSvg = renderSvg({ variant: "favicon", tone: "dark", size: 64 });
fs.writeFileSync(path.join(root, "public", "favicon.svg"), favSvg, "utf8");
fs.writeFileSync(
  path.join(brandDir, "aki-favicon-32.png"),
  new Resvg(favSvg, { fitTo: { mode: "width", value: 32 } }).render().asPng()
);
fs.writeFileSync(
  path.join(brandDir, "aki-favicon-16.png"),
  new Resvg(favSvg, { fitTo: { mode: "width", value: 16 } }).render().asPng()
);
fs.writeFileSync(
  path.join(appDir, "icon.png"),
  new Resvg(appIconSvg, { fitTo: { mode: "width", value: 192 } }).render().asPng()
);

console.log("Generated AKI brand SVG and PNG assets in public/brand/ and src/app/icon.png");
