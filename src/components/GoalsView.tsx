"use client";

import React, { useState } from "react";
import { ArrowUpRight, FileText, Plus, Target, Trash2, User } from "lucide-react";
import { useWorkspace } from "./WorkspaceContext";
import { Badge, Button, Card, EmptyState, Input, PageHeader, ProgressBar } from "./ui/primitives";
import { Interactive3DCard } from "./ui/Interactive3DCard";

export function GoalsView() {
  const { goals, resources, createGoalItem, updateGoalItem, deleteGoalItem } = useWorkspace();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Engineering");
  const [targetValue, setTargetValue] = useState(100);
  const [unit, setUnit] = useState("%");

  const skillItems = resources.filter((r) => r.domain === "digital_resource");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await createGoalItem({ title: title.trim(), category, targetValue, unit });
    setTitle("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Skills & Milestones"
        title="Skills & Goals"
        description="Access published skill PDFs / skill.md guides and track measurable milestones."
      />

      {skillItems.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-black text-[var(--text-primary)]">
              Published Skills ({skillItems.length})
            </h2>
            <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[var(--accent-primary)]">
              PDF &amp; SKILL.MD LIBRARY
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {skillItems.map((skill) => (
              <Interactive3DCard key={skill.id} accentColor="#E6D3B8" tiltStrength={8} className="flex flex-col justify-between p-5">
                <div>
                  {skill.metadata.imageUrl && (
                    <div className="mb-3.5 h-32 w-full overflow-hidden rounded-2xl border border-white/10 bg-[var(--bg-secondary)]">
                      <img
                        src={skill.metadata.imageUrl}
                        alt={skill.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="cyan">
                      <FileText className="h-3 w-3" /> {skill.metadata.assetType || "SKILL"}
                    </Badge>
                    {skill.metadata.fileSizeLabel && (
                      <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                        {skill.metadata.fileSizeLabel}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2.5 type-card text-base">{skill.title}</h3>
                  <p className="mt-1 type-support">{skill.subtitle}</p>
                  {skill.metadata.publishedBy && (
                    <div className="mt-2.5 inline-flex items-center gap-1 font-mono-tech text-[10px] text-[#E6D3B8]">
                      <User className="h-3 w-3 text-[#C084FC]" /> Published by {skill.metadata.publishedBy}
                    </div>
                  )}
                </div>

                {skill.url && (
                  <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                    <a
                      href={skill.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="aki-liquid-btn inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#E6D3B8]/30 bg-gradient-to-r from-[#7C3AED] to-[#A855F7] px-4 py-2 font-heading text-xs font-bold text-[#FAF5EE]"
                    >
                      Open {skill.metadata.assetType || "Skill File"} <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
              </Interactive3DCard>
            ))}
          </div>
        </section>
      )}

      <Card className="p-4">
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="New measurable goal..."
            className="md:col-span-2"
          />
          <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category" />
          <div className="flex gap-2">
            <Input
              type="number"
              min={1}
              value={targetValue}
              onChange={(e) => setTargetValue(Number(e.target.value))}
              className="font-mono-tech"
            />
            <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="%" className="font-mono-tech" />
          </div>
          <Button type="submit" leftIcon={<Plus className="h-3.5 w-3.5" />}>
            Add Goal
          </Button>
        </form>
      </Card>

      {goals.length === 0 ? (
        <EmptyState
          icon={<Target className="h-5 w-5" />}
          title="No strategic goals yet"
          description="Define a target metric above to track your progress over time."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {goals.map((g) => {
            const pct = Math.min(100, Math.round((g.currentValue / Math.max(1, g.targetValue)) * 100));
            return (
              <Interactive3DCard key={g.id} accentColor="#C084FC" tiltStrength={8} className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge tone={g.status === "completed" ? "success" : "violet"}>{g.category}</Badge>
                    <h3 className="mt-2 type-card text-base">{g.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteGoalItem(g.id)}
                    aria-label={`Delete ${g.title}`}
                    className="rounded-lg p-1 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-4 flex items-center justify-between font-mono-tech text-xs">
                  <span className="text-[var(--text-secondary)]">
                    {g.currentValue} / {g.targetValue} {g.unit}
                  </span>
                  <span className="text-[var(--accent-cyan)]">{pct}%</span>
                </div>

                <div className="mt-2">
                  <ProgressBar value={pct} tone="violet" label={g.title} />
                </div>

                <input
                  type="range"
                  min={0}
                  max={g.targetValue}
                  value={g.currentValue}
                  aria-label={`Update progress for ${g.title}`}
                  onChange={(e) => void updateGoalItem(g.id, { currentValue: Number(e.target.value) })}
                  className="mt-3 w-full accent-[#A855F7] cursor-pointer"
                />
              </Interactive3DCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
