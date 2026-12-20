"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  ActivityLog,
  AnalyticsSummary,
  CalendarEventItem,
  GoalItem,
  ResourceDomain,
  ResourceItem,
  TaskItem,
  VaultItemDecrypted,
  VaultItemSummary,
  WorkspaceSettings,
} from "@/lib/types";

interface WorkspaceContextValue {
  settings: WorkspaceSettings;
  resources: ResourceItem[];
  tasks: TaskItem[];
  goals: GoalItem[];
  calendarEvents: CalendarEventItem[];
  analytics: AnalyticsSummary;
  activity: ActivityLog[];
  vaultStatus: { initialized: boolean; unlocked: boolean; entryCount: number };
  vaultSummaries: VaultItemSummary[];
  vaultDecrypted: VaultItemDecrypted[] | null;

  paletteOpen: boolean;
  setPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;
  openNewModal: (domain?: ResourceDomain) => void;
  openEditModal: (item: ResourceItem) => void;
  notify: (msg: string) => void;

  refreshAll: () => Promise<void>;
  refreshVault: () => Promise<void>;
  launchResource: (item: ResourceItem, mode?: "web" | "uri" | "folder") => Promise<void>;
  updateResourceItem: (id: string, patch: Partial<ResourceItem>) => Promise<void>;
  deleteResourceItem: (item: ResourceItem) => void;
  togglePinResource: (item: ResourceItem) => Promise<void>;
  saveResource: (payload: Record<string, unknown>, editingId?: string) => Promise<void>;

  createTaskItem: (payload: { title: string; priority: "P1" | "P2" | "P3"; dueDate?: string; description?: string }) => Promise<void>;
  updateTaskItem: (id: string, patch: Partial<TaskItem>) => Promise<void>;
  deleteTaskItem: (id: string) => Promise<void>;

  createGoalItem: (payload: { title: string; category: string; targetValue: number; unit: string }) => Promise<void>;
  updateGoalItem: (id: string, patch: Partial<GoalItem>) => Promise<void>;
  deleteGoalItem: (id: string) => Promise<void>;

  createCalendarItem: (payload: {
    title: string;
    description?: string;
    eventDate: string;
    startTime: string;
    endTime: string;
    category: CalendarEventItem["category"];
  }) => Promise<void>;
  deleteCalendarItem: (id: string) => Promise<void>;

  logFocusSession: (label: string, durationMinutes: number, mode: "deep_work" | "pomodoro" | "sprint") => Promise<void>;
  saveSettings: (patch: Partial<WorkspaceSettings>) => Promise<void>;

  modalOpen: boolean;
  setModalOpen: (v: boolean) => void;
  modalDomain: ResourceDomain;
  editingItem: ResourceItem | null;
  pendingDelete: ResourceItem | null;
  setPendingDelete: (item: ResourceItem | null) => void;
  confirmDelete: () => Promise<void>;
  toast: string | null;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return ctx;
}

export function WorkspaceProvider({
  initialData,
  children,
}: {
  initialData: {
    settings: WorkspaceSettings;
    resources: ResourceItem[];
    tasks: TaskItem[];
    goals: GoalItem[];
    calendarEvents: CalendarEventItem[];
    analytics: AnalyticsSummary;
    activity: ActivityLog[];
    vaultStatus: { initialized: boolean; unlocked: boolean; entryCount: number };
    vaultSummaries: VaultItemSummary[];
  };
  children: React.ReactNode;
}) {
  const [settings, setSettings] = useState(initialData.settings);
  const [resources, setResources] = useState(initialData.resources);
  const [tasks, setTasks] = useState(initialData.tasks);
  const [goals, setGoals] = useState(initialData.goals);
  const [calendarEvents, setCalendarEvents] = useState(initialData.calendarEvents);
  const [analytics, setAnalytics] = useState(initialData.analytics);
  const [activity, setActivity] = useState(initialData.activity);
  const [vaultStatus, setVaultStatus] = useState(initialData.vaultStatus);
  const [vaultSummaries, setVaultSummaries] = useState(initialData.vaultSummaries);
  const [vaultDecrypted, setVaultDecrypted] = useState<VaultItemDecrypted[] | null>(null);

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalDomain, setModalDomain] = useState<ResourceDomain>("web_app");
  const [editingItem, setEditingItem] = useState<ResourceItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ResourceItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => setToast(msg), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((p) => !p);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const refreshAll = useCallback(async () => {
    const [resR, taskR, goalR, calR, anaR] = await Promise.all([
      fetch("/api/resources"),
      fetch("/api/tasks"),
      fetch("/api/goals"),
      fetch("/api/calendar"),
      fetch("/api/analytics"),
    ]);
    if (resR.ok) setResources(((await resR.json()) as { items: ResourceItem[] }).items);
    if (taskR.ok) setTasks(((await taskR.json()) as { items: TaskItem[] }).items);
    if (goalR.ok) setGoals(((await goalR.json()) as { items: GoalItem[] }).items);
    if (calR.ok) setCalendarEvents(((await calR.json()) as { items: CalendarEventItem[] }).items);
    if (anaR.ok) {
      const data = (await anaR.json()) as { summary: AnalyticsSummary; activity: ActivityLog[] };
      setAnalytics(data.summary);
      setActivity(data.activity);
    }
  }, []);

  const refreshVault = useCallback(async () => {
    const res = await fetch("/api/vault");
    if (res.ok) {
      const data = (await res.json()) as {
        status: { initialized: boolean; unlocked: boolean; entryCount: number };
        summaries: VaultItemSummary[];
        decrypted: VaultItemDecrypted[] | null;
      };
      setVaultStatus(data.status);
      setVaultSummaries(data.summaries);
      setVaultDecrypted(data.decrypted);
    }
  }, []);

  const launchResource = useCallback(
    async (item: ResourceItem, mode: "web" | "uri" | "folder" = "web") => {
      const res = await fetch(`/api/resources/${item.id}/launch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const data = (await res.json()) as { launchUrl?: string | null; message?: string };
      if (data.launchUrl) {
        window.open(data.launchUrl, "_blank", "noopener,noreferrer");
        notify(`Launched ${item.title}`);
      } else if (data.message) {
        notify(data.message);
      } else {
        notify(`Launched ${item.title}`);
      }
      await refreshAll();
    },
    [notify, refreshAll]
  );

  const updateResourceItem = useCallback(
    async (id: string, patch: Partial<ResourceItem>) => {
      await fetch(`/api/resources/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      await refreshAll();
    },
    [refreshAll]
  );

  const togglePinResource = useCallback(
    async (item: ResourceItem) => {
      await updateResourceItem(item.id, { isPinned: !item.isPinned });
      notify(item.isPinned ? `Unpinned ${item.title}` : `Pinned ${item.title} to Quick Access`);
    },
    [notify, updateResourceItem]
  );

  const saveResource = useCallback(
    async (payload: Record<string, unknown>, editingId?: string) => {
      const res = await fetch(editingId ? `/api/resources/${editingId}` : "/api/resources", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to save resource");
      await refreshAll();
      notify(editingId ? "Resource updated" : "Resource added to workspace");
    },
    [notify, refreshAll]
  );

  const confirmDelete = useCallback(async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    await fetch(`/api/resources/${target.id}`, { method: "DELETE" });
    setPendingDelete(null);
    await refreshAll();
    notify(`Moved ${target.title} to Trash`);
  }, [pendingDelete, notify, refreshAll]);

  const createTaskItem = useCallback(
    async (payload: { title: string; priority: "P1" | "P2" | "P3"; dueDate?: string; description?: string }) => {
      await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      await refreshAll();
      notify("Task added");
    },
    [notify, refreshAll]
  );

  const updateTaskItem = useCallback(
    async (id: string, patch: Partial<TaskItem>) => {
      await fetch("/api/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      await refreshAll();
    },
    [refreshAll]
  );

  const deleteTaskItem = useCallback(
    async (id: string) => {
      await fetch(`/api/tasks?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      await refreshAll();
      notify("Task removed");
    },
    [notify, refreshAll]
  );

  const createGoalItem = useCallback(
    async (payload: { title: string; category: string; targetValue: number; unit: string }) => {
      await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      await refreshAll();
      notify("Goal created");
    },
    [notify, refreshAll]
  );

  const updateGoalItem = useCallback(
    async (id: string, patch: Partial<GoalItem>) => {
      await fetch("/api/goals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      await refreshAll();
    },
    [refreshAll]
  );

  const deleteGoalItem = useCallback(
    async (id: string) => {
      await fetch(`/api/goals?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      await refreshAll();
      notify("Goal deleted");
    },
    [notify, refreshAll]
  );

  const createCalendarItem = useCallback(
    async (payload: {
      title: string;
      description?: string;
      eventDate: string;
      startTime: string;
      endTime: string;
      category: CalendarEventItem["category"];
    }) => {
      const res = await fetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const d = (await res.json()) as { error?: string };
        throw new Error(d.error || "Failed to add event");
      }
      await refreshAll();
      notify("Calendar event scheduled");
    },
    [notify, refreshAll]
  );

  const deleteCalendarItem = useCallback(
    async (id: string) => {
      await fetch(`/api/calendar?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      await refreshAll();
      notify("Event deleted");
    },
    [notify, refreshAll]
  );

  const logFocusSession = useCallback(
    async (label: string, durationMinutes: number, mode: "deep_work" | "pomodoro" | "sprint") => {
      await fetch("/api/focus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label, durationMinutes, mode }),
      });
      await refreshAll();
      notify(`Logged ${durationMinutes}m focus sprint`);
    },
    [notify, refreshAll]
  );

  const saveSettings = useCallback(
    async (patch: Partial<WorkspaceSettings>) => {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const data = (await res.json()) as { settings: WorkspaceSettings };
        setSettings(data.settings);
      }
    },
    []
  );

  const openNewModal = useCallback((domain: ResourceDomain = "web_app") => {
    setEditingItem(null);
    setModalDomain(domain);
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((item: ResourceItem) => {
    setEditingItem(item);
    setModalOpen(true);
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        settings,
        resources,
        tasks,
        goals,
        calendarEvents,
        analytics,
        activity,
        vaultStatus,
        vaultSummaries,
        vaultDecrypted,
        paletteOpen,
        setPaletteOpen,
        openNewModal,
        openEditModal,
        notify,
        refreshAll,
        refreshVault,
        launchResource,
        updateResourceItem,
        deleteResourceItem: setPendingDelete,
        togglePinResource,
        saveResource,
        createTaskItem,
        updateTaskItem,
        deleteTaskItem,
        createGoalItem,
        updateGoalItem,
        deleteGoalItem,
        createCalendarItem,
        deleteCalendarItem,
        logFocusSession,
        saveSettings,
        modalOpen,
        setModalOpen,
        modalDomain,
        editingItem,
        pendingDelete,
        setPendingDelete,
        confirmDelete,
        toast,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}
