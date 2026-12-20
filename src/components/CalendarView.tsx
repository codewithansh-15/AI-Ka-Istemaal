"use client";

import React, { useMemo, useState } from "react";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, Plus, Trash2 } from "lucide-react";
import { CalendarCategory } from "@/lib/types";
import { useWorkspace } from "./WorkspaceContext";
import { Badge, Button, Card, FieldWrapper, Input, PageHeader, Select, Textarea } from "./ui/primitives";
import { Modal } from "./ui/overlays";

const CATEGORY_TONE: Record<CalendarCategory, "accent" | "danger" | "cyan" | "violet" | "neutral"> = {
  focus: "accent",
  deadline: "danger",
  learning: "cyan",
  meeting: "violet",
  personal: "neutral",
};

export function CalendarView() {
  const { calendarEvents, createCalendarItem, deleteCalendarItem } = useWorkspace();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventDate, setEventDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("11:00");
  const [category, setCategory] = useState<CalendarCategory>("focus");
  const [saving, setSaving] = useState(false);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthLabel = cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const gridDays = useMemo(() => {
    const firstDayWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ dateStr: string; dayNum: number } | null> = [];
    for (let i = 0; i < firstDayWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, "0");
      const dd = String(d).padStart(2, "0");
      cells.push({ dateStr: `${year}-${mm}-${dd}`, dayNum: d });
    }
    return cells;
  }, [year, month]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, typeof calendarEvents>();
    for (const ev of calendarEvents) {
      const arr = map.get(ev.eventDate) ?? [];
      arr.push(ev);
      map.set(ev.eventDate, arr);
    }
    return map;
  }, [calendarEvents]);

  const selectedEvents = eventsByDate.get(selectedDate) ?? [];

  const handleOpenAdd = (date?: string) => {
    setEventDate(date ?? selectedDate);
    setTitle("");
    setDescription("");
    setModalOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await createCalendarItem({
        title: title.trim(),
        description: description.trim(),
        eventDate,
        startTime,
        endTime,
        category,
      });
      setSelectedDate(eventDate);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Schedule"
        title="Calendar"
        description="Coordinate focus blocks, course labs, project deadlines, and personal routines."
        actions={
          <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => handleOpenAdd()}>
            Schedule Event
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Monthly Calendar Grid */}
        <Card className="p-5 xl:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="type-section">{monthLabel}</h2>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCursor(new Date(year, month - 1, 1))}
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  const now = new Date();
                  setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
                  setSelectedDate(now.toISOString().slice(0, 10));
                }}
              >
                Today
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCursor(new Date(year, month + 1, 1))}
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center type-meta pb-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {gridDays.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="h-20 rounded-xl bg-white/[0.015]" />;
              }
              const dayEvents = eventsByDate.get(cell.dateStr) ?? [];
              const isSelected = cell.dateStr === selectedDate;
              const isToday = cell.dateStr === new Date().toISOString().slice(0, 10);

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr)}
                  className={`flex h-20 flex-col justify-between rounded-xl border p-2 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/12"
                      : "border-[var(--border-subtle)] bg-[var(--bg-secondary)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <span
                    className={`font-mono-tech text-xs ${
                      isToday ? "font-bold text-[var(--accent-cyan)]" : isSelected ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)]"
                    }`}
                  >
                    {cell.dayNum}
                  </span>
                  <div className="space-y-0.5 overflow-hidden">
                    {dayEvents.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        className="truncate rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-primary)]"
                      >
                        {ev.title}
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <div className="font-mono-tech text-[9px] text-[var(--accent-primary)]">+{dayEvents.length - 2} more</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Selected Day Agenda + Upcoming */}
        <div className="space-y-6 xl:col-span-4">
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div>
                <div className="type-meta uppercase">Selected Day</div>
                <div className="type-section">{selectedDate}</div>
              </div>
              <Button variant="secondary" size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => handleOpenAdd(selectedDate)}>
                Add
              </Button>
            </div>

            <div className="space-y-3">
              {selectedEvents.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-secondary)]">No events scheduled for this date.</p>
              ) : (
                selectedEvents.map((ev) => (
                  <div key={ev.id} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <Badge tone={CATEGORY_TONE[ev.category]}>{ev.category}</Badge>
                      <button
                        type="button"
                        onClick={() => void deleteCalendarItem(ev.id)}
                        aria-label={`Delete ${ev.title}`}
                        className="text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-2 type-card">{ev.title}</div>
                    {ev.description && <p className="mt-1 text-xs text-[var(--text-secondary)]">{ev.description}</p>}
                    <div className="mt-2 flex items-center gap-1.5 type-meta">
                      <Clock className="h-3 w-3" />
                      <span>
                        {ev.startTime} – {ev.endTime}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-[var(--accent-primary)]" />
              <h3 className="type-section">Upcoming Schedule</h3>
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {calendarEvents.slice(0, 6).map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setSelectedDate(ev.eventDate)}
                  className="flex w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-left text-xs hover:border-[var(--border-strong)] cursor-pointer"
                >
                  <span className="truncate font-medium text-[var(--text-primary)]">{ev.title}</span>
                  <span className="shrink-0 type-meta">{ev.eventDate}</span>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Calendar Event" maxWidth="max-w-md">
        <form onSubmit={handleCreate} className="space-y-4">
          <FieldWrapper label="Event Title *">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Deep Work Sprint" />
          </FieldWrapper>
          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper label="Date">
              <Input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="font-mono-tech text-xs" />
            </FieldWrapper>
            <FieldWrapper label="Category">
              <Select value={category} onChange={(e) => setCategory(e.target.value as CalendarCategory)}>
                <option value="focus">Focus Block</option>
                <option value="learning">Learning</option>
                <option value="deadline">Deadline</option>
                <option value="meeting">Meeting</option>
                <option value="personal">Personal</option>
              </Select>
            </FieldWrapper>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper label="Start Time">
              <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="font-mono-tech text-xs" />
            </FieldWrapper>
            <FieldWrapper label="End Time">
              <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="font-mono-tech text-xs" />
            </FieldWrapper>
          </div>
          <FieldWrapper label="Notes">
            <Textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional agenda..." />
          </FieldWrapper>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Event
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
