import type { Metadata } from "next";
import {
  getAnalyticsSummary,
  getVaultStatus,
  getWorkspaceSettings,
  listCalendarEvents,
  listGoals,
  listRecentActivity,
  listResources,
  listTasks,
  listVaultEntries,
} from "@/lib/db";
import { WorkspaceProvider } from "@/components/WorkspaceContext";
import { WorkspaceShell } from "@/components/WorkspaceShell";

export const metadata: Metadata = {
  title: {
    default: "Workspace Hub — AI Ka Istemaal (AKI)",
    template: "%s | AKI Workspace",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const initialData = {
    settings: getWorkspaceSettings(),
    resources: listResources(),
    tasks: listTasks(),
    goals: listGoals(),
    calendarEvents: listCalendarEvents(),
    analytics: getAnalyticsSummary(),
    activity: listRecentActivity(25),
    vaultStatus: getVaultStatus(),
    vaultSummaries: listVaultEntries().summaries,
  };

  return (
    <WorkspaceProvider initialData={initialData}>
      <WorkspaceShell>{children}</WorkspaceShell>
    </WorkspaceProvider>
  );
}
