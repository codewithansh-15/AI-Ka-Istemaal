"use client";

import { AnalyticsHub } from "@/components/AnalyticsHub";
import { useWorkspace } from "@/components/WorkspaceContext";

export default function AnalyticsPage() {
  const { analytics, activity } = useWorkspace();
  return <AnalyticsHub analytics={analytics} activity={activity} />;
}
