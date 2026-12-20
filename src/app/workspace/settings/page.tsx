"use client";

import { SettingsBrandStudio } from "@/components/SettingsBrandStudio";
import { useWorkspace } from "@/components/WorkspaceContext";

export default function SettingsPage() {
  const { settings, saveSettings, refreshAll, notify } = useWorkspace();
  return (
    <SettingsBrandStudio
      settings={settings}
      onSaveSettings={saveSettings}
      onImportDone={refreshAll}
      onNotify={notify}
    />
  );
}
