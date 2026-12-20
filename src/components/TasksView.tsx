"use client";

import React, { useState } from "react";
import { CheckCircle2, Circle, Plus, Trash2 } from "lucide-react";
import { TaskItem } from "@/lib/types";
import { useWorkspace } from "./WorkspaceContext";
import { Badge, Button, Card, EmptyState, Input, PageHeader, Select, Tabs } from "./ui/primitives";

export function TasksView() {
  const { tasks, createTaskItem, updateTaskItem, deleteTaskItem } = useWorkspace();
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<"P1" | "P2" | "P3">("P1");
  const [dueDate, setDueDate] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | TaskItem["status"]>("all");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await createTaskItem({ title: title.trim(), priority, dueDate: dueDate || undefined });
    setTitle("");
    setDueDate("");
  };

  const filtered = tasks.filter((t) => statusFilter === "all" || t.status === statusFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Execution"
        title="Tasks"
        description="Prioritize action items across projects, learning goals, and daily workflows."
      />

      <Card className="p-4">
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Capture a new task..."
            className="md:col-span-2"
          />
          <Select value={priority} onChange={(e) => setPriority(e.target.value as "P1" | "P2" | "P3")}>
            <option value="P1">P1 — Critical</option>
            <option value="P2">P2 — Normal</option>
            <option value="P3">P3 — Low</option>
          </Select>
          <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="font-mono-tech text-xs" />
          <Button type="submit" leftIcon={<Plus className="h-3.5 w-3.5" />}>
            Add Task
          </Button>
        </form>
      </Card>

      <Tabs
        value={statusFilter}
        onChange={setStatusFilter}
        items={[
          { id: "all", label: "All", count: tasks.length },
          { id: "in_progress", label: "In Progress", count: tasks.filter((t) => t.status === "in_progress").length },
          { id: "inbox", label: "Inbox", count: tasks.filter((t) => t.status === "inbox").length },
          { id: "blocked", label: "Blocked", count: tasks.filter((t) => t.status === "blocked").length },
          { id: "done", label: "Done", count: tasks.filter((t) => t.status === "done").length },
        ]}
      />

      {filtered.length === 0 ? (
        <EmptyState title="No tasks in this view" description="Capture a task above or switch filters to review completed work." />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((t) => {
            const done = t.status === "done";
            return (
              <Card key={t.id} className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => void updateTaskItem(t.id, { status: done ? "inbox" : "done" })}
                    aria-label={done ? `Reopen ${t.title}` : `Complete ${t.title}`}
                    className="mt-0.5 text-[var(--accent-primary)] hover:text-[var(--accent-cyan)] cursor-pointer"
                  >
                    {done ? <CheckCircle2 className="h-5 w-5 text-[var(--accent-cyan)]" /> : <Circle className="h-5 w-5" />}
                  </button>
                  <div>
                    <div className={`text-sm font-medium ${done ? "line-through text-[var(--text-muted)]" : "text-[var(--text-primary)]"}`}>
                      {t.title}
                    </div>
                    {t.description && <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{t.description}</p>}
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <Select
                    value={t.status}
                    aria-label={`Status for ${t.title}`}
                    onChange={(e) => void updateTaskItem(t.id, { status: e.target.value as TaskItem["status"] })}
                    className="h-8 w-32 text-xs"
                  >
                    <option value="inbox">Inbox</option>
                    <option value="in_progress">In Progress</option>
                    <option value="blocked">Blocked</option>
                    <option value="done">Done</option>
                  </Select>
                  <Badge tone={t.priority === "P1" ? "accent" : "neutral"}>{t.priority}</Badge>
                  {t.dueDate && <span className="type-meta">{t.dueDate}</span>}
                  <button
                    type="button"
                    onClick={() => void deleteTaskItem(t.id)}
                    aria-label={`Delete ${t.title}`}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
