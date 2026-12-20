import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import "@fontsource-variable/outfit";
import "@fontsource-variable/plus-jakarta-sans";
import { SmoothExperienceProvider } from "@/components/SmoothExperienceProvider";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#090612" },
    { media: "(prefers-color-scheme: light)", color: "#F5EFE6" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "AI Ka Istemaal (AKI) — Personal Digital Command Center",
    template: "%s | AI Ka Istemaal (AKI)",
  },
  description:
    "Your Entire Digital World. One Command Center. Connect web apps, projects, websites, games, courses, social accounts, and encrypted secrets in one workspace.",
  keywords: [
    "AI Ka Istemaal",
    "AKI",
    "Personal Digital Command Center",
    "Workspace Hub",
    "Project Management",
    "Encrypted Vault",
  ],
  authors: [{ name: "AI Ka Istemaal" }],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "/",
    title: "AI Ka Istemaal (AKI) — Personal Digital Command Center",
    description:
      "Bring your applications, websites, projects, games, courses, and social accounts together in one fast, encrypted digital OS.",
    siteName: "AI Ka Istemaal",
    images: [
      {
        url: "/visuals/aki-spatial-core.jpg",
        width: 1376,
        height: 768,
        alt: "AI Ka Istemaal (AKI) — Personal Digital Command Center",
      },
      {
        url: "/brand/aki-official-logo.png",
        width: 512,
        height: 512,
        alt: "AI Ka Istemaal (AKI) Official Emblem",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Ka Istemaal (AKI) — Personal Digital Command Center",
    description: "Your Entire Digital World. One Command Center.",
    images: ["/visuals/aki-spatial-core.jpg"],
  },
  icons: {
    icon: [
      { url: "/brand/aki-favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/aki-official-logo.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/brand/aki-app-icon-192.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${GeistMono.variable} dark`}>
      <body className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] selection:bg-[var(--accent-primary)]/30 selection:text-[var(--text-primary)]">
        <SmoothExperienceProvider />
        {children}
      </body>
    </html>
  );
}
