"use client";

import React, { useEffect, useState } from "react";
import { Check, Pause, Play, RotateCcw, Timer } from "lucide-react";
import { Button, Card, Input, ProgressBar } from "./ui/primitives";

interface FocusTimerWidgetProps {
  onLogSession: (label: string, durationMinutes: number, mode: "deep_work" | "pomodoro" | "sprint") => Promise<void>;
}

const PRESETS = [
  { id: "pomodoro" as const, minutes: 25 },
  { id: "deep_work" as const, minutes: 50 },
  { id: "sprint" as const, minutes: 15 },
];

export function FocusTimerWidget({ onLogSession }: FocusTimerWidgetProps) {
  const [mode, setMode] = useState<"deep_work" | "pomodoro" | "sprint">("pomodoro");
  const [label, setLabel] = useState("Deep Work Session");
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          const mins = Math.max(1, Math.round(totalSeconds / 60));
          void onLogSession(label, mins, mode);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, totalSeconds, label, mode, onLogSession]);

  const selectPreset = (preset: (typeof PRESETS)[number]) => {
    setRunning(false);
    setMode(preset.id);
    const secs = preset.minutes * 60;
    setTotalSeconds(secs);
    setSecondsLeft(secs);
  };

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secsDisplay = String(secondsLeft % 60).padStart(2, "0");
  const pct = totalSeconds > 0 ? Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100) : 0;

  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4 text-[var(--accent-cyan)]" />
          <h2 className="type-section">Focus Timer</h2>
        </div>
        <div className="flex gap-1">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => selectPreset(p)}
              className={`rounded-lg px-2 py-1 font-mono-tech text-[10px] transition cursor-pointer ${
                mode === p.id
                  ? "bg-[var(--accent-primary)]/16 text-[var(--accent-primary)] border border-[var(--accent-primary)]/35"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              {p.minutes}m
            </button>
          ))}
        </div>
      </div>

      <Input
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="Focus objective..."
        aria-label="Focus objective"
        className="mb-3 text-xs"
      />

      <div className="mb-3 flex items-center justify-between">
        <div className="font-mono-tech text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          {minsDisplay}:{secsDisplay}
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            leftIcon={running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            onClick={() => setRunning((r) => !r)}
          >
            {running ? "Pause" : "Start"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-label="Reset timer"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(totalSeconds);
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            aria-label="Log focus sprint"
            onClick={() => {
              const elapsed = Math.max(5, Math.round((totalSeconds - secondsLeft) / 60) || Math.round(totalSeconds / 60));
              void onLogSession(label, elapsed, mode);
            }}
          >
            <Check className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
          </Button>
        </div>
      </div>

      <ProgressBar value={pct} tone="cyan" label="Focus sprint progress" />
    </Card>
  );
}
