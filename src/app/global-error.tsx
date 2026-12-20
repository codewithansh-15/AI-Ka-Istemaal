"use client";

import React from "react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="flex min-h-screen flex-col items-center justify-center bg-[#090612] px-6 text-center text-[#F7F1E7]">
        <div className="max-w-md rounded-2xl border border-[#E6D3B8]/15 bg-[#151026] p-8">
          <h1 className="text-xl font-bold">Application Recovery Mode</h1>
          <p className="mt-2 text-sm text-[#CCBEA8]">
            AKI encountered a root layout error. Click below to safely reinitialize the interface.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 rounded-xl bg-[#A855F7] px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
          >
            Reload Interface
          </button>
        </div>
      </body>
    </html>
  );
}
