"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { RotateCcw, ShieldAlert } from "lucide-react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("AKI route boundary caught error:", error.digest ?? error.message);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-primary)] px-6 py-16 text-center">
      <div className="aki-glass-panel max-w-md p-8">
        <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/12 text-rose-400">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <h1 className="font-heading text-xl font-bold text-[var(--text-primary)]">
          Unexpected Interface Error
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          A recoverable exception occurred while rendering this view. Your local SQLite data and encrypted vault remain intact.
        </p>
        {error.digest && (
          <div className="mt-3 font-mono-tech text-[11px] text-[var(--text-muted)]">
            Ref: {error.digest}
          </div>
        )}
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#A855F7] px-4 py-2.5 text-xs font-semibold text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Try Again
          </button>
          <Link
            href="/"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)]"
          >
            Return Home
          </Link>
        </div>
      </div>
    </main>
  );
}
