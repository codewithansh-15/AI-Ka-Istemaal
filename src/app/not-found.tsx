import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { AkiLogo } from "@/components/AkiLogo";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-primary)] px-6 py-16 text-center">
      <div className="aki-glass-panel max-w-md p-8">
        <div className="mb-5 flex justify-center">
          <AkiLogo variant="compact" size={44} />
        </div>
        <div className="font-mono-tech text-xs uppercase tracking-[0.18em] text-[var(--accent-primary)]">
          404 // Route Not Found
        </div>
        <h1 className="mt-2 font-heading text-2xl font-bold text-[var(--text-primary)]">
          Signal Lost in Space
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          The page or workspace module you requested does not exist or has been relocated.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]/40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
          <Link
            href="/workspace"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#A855F7] px-4 py-2.5 text-xs font-semibold text-white"
          >
            <Compass className="h-3.5 w-3.5" />
            Enter Workspace
          </Link>
        </div>
      </div>
    </main>
  );
}
