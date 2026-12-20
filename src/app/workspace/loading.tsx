import React from "react";
import { Skeleton } from "@/components/ui/primitives";

export default function WorkspaceLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading workspace section">
      <div className="aki-surface p-6 sm:p-8">
        <Skeleton className="h-5 w-32 rounded-full" />
        <Skeleton className="mt-4 h-9 w-64" />
        <Skeleton className="mt-2 h-4 w-96 max-w-full" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-36 rounded-2xl" />
        <Skeleton className="h-36 rounded-2xl" />
        <Skeleton className="h-36 rounded-2xl" />
        <Skeleton className="h-36 rounded-2xl" />
      </div>
    </div>
  );
}
