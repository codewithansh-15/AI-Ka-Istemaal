"use client";

import React, { useEffect, useState } from "react";
import { DOMAIN_CATALOG, ResourceDomain, ResourceItem } from "@/lib/types";
import { Button, FieldWrapper, Input, Select, Textarea } from "./ui/primitives";
import { Modal } from "./ui/overlays";

interface ResourceModalProps {
  open: boolean;
  initialDomain?: ResourceDomain;
  editingItem?: ResourceItem | null;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>, editingId?: string) => Promise<void>;
}

const RESOURCE_DOMAINS = DOMAIN_CATALOG.filter((d) => d.id !== "task_goal");

export function ResourceModal({
  open,
  initialDomain = "web_app",
  editingItem,
  onClose,
  onSave,
}: ResourceModalProps) {
  const [domain, setDomain] = useState<ResourceDomain>(initialDomain);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [url, setUrl] = useState("");
  const [localPath, setLocalPath] = useState("");
  const [launchUri, setLaunchUri] = useState("");
  const [status, setStatus] = useState<ResourceItem["status"]>("active");
  const [tagsRaw, setTagsRaw] = useState("");
  const [notes, setNotes] = useState("");
  const [isPinned, setIsPinned] = useState(false);
  const [accentColor, setAccentColor] = useState("#A855F7");

  const [stackRaw, setStackRaw] = useState("");
  const [progress, setProgress] = useState(0);
  const [devPort, setDevPort] = useState("");
  const [platform, setPlatform] = useState("");
  const [genre, setGenre] = useState("");
  const [playtimeHours, setPlaytimeHours] = useState("");
  const [provider, setProvider] = useState("");
  const [lessonsCompleted, setLessonsCompleted] = useState(0);
  const [lessonsTotal, setLessonsTotal] = useState(12);
  const [handle, setHandle] = useState("");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [assetType, setAssetType] = useState("");
  const [snippet, setSnippet] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingItem) {
      setDomain(editingItem.domain);
      setTitle(editingItem.title);
      setSubtitle(editingItem.subtitle);
      setUrl(editingItem.url);
      setLocalPath(editingItem.localPath);
      setLaunchUri(editingItem.launchUri);
      setStatus(editingItem.status);
      setTagsRaw(editingItem.tags.join(", "));
      setNotes(editingItem.notes);
      setIsPinned(editingItem.isPinned);
      setAccentColor(editingItem.accentColor);
      setStackRaw((editingItem.metadata.stack ?? []).join(", "));
      setProgress(editingItem.metadata.progress ?? 0);
      setDevPort(editingItem.metadata.devPort ? String(editingItem.metadata.devPort) : "");
      setPlatform(editingItem.metadata.platform ?? "");
      setGenre(editingItem.metadata.genre ?? "");
      setPlaytimeHours(editingItem.metadata.playtimeHours ? String(editingItem.metadata.playtimeHours) : "");
      setProvider(editingItem.metadata.provider ?? "");
      setLessonsCompleted(editingItem.metadata.lessonsCompleted ?? 0);
      setLessonsTotal(editingItem.metadata.lessonsTotal ?? 12);
      setHandle(editingItem.metadata.handle ?? "");
      setTwoFactorEnabled(editingItem.metadata.twoFactorEnabled ?? true);
      setAssetType(editingItem.metadata.assetType ?? "");
      setSnippet(editingItem.metadata.snippet ?? "");
    } else {
      setDomain(initialDomain);
      setTitle("");
      setSubtitle("");
      setUrl("");
      setLocalPath("");
      setLaunchUri("");
      setStatus("active");
      setTagsRaw("");
      setNotes("");
      setIsPinned(false);
      setAccentColor("#A855F7");
      setStackRaw("");
      setProgress(0);
      setDevPort("");
      setPlatform("");
      setGenre("");
      setPlaytimeHours("");
      setProvider("");
      setLessonsCompleted(0);
      setLessonsTotal(12);
      setHandle("");
      setTwoFactorEnabled(true);
      setAssetType("");
      setSnippet("");
    }
  }, [open, editingItem, initialDomain]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const metadata: Record<string, unknown> = {};
      if (domain === "software_project") {
        metadata.stack = stackRaw.split(",").map((s) => s.trim()).filter(Boolean);
        metadata.progress = Number(progress);
        if (devPort) metadata.devPort = Number(devPort);
      } else if (domain === "browser_game" || domain === "pc_game") {
        if (platform) metadata.platform = platform;
        if (genre) metadata.genre = genre;
        if (playtimeHours) metadata.playtimeHours = Number(playtimeHours);
      } else if (domain === "online_course" || domain === "learning_resource") {
        if (provider) metadata.provider = provider;
        if (domain === "online_course") {
          metadata.lessonsCompleted = Number(lessonsCompleted);
          metadata.lessonsTotal = Math.max(1, Number(lessonsTotal));
        }
      } else if (domain === "social_account") {
        if (handle) metadata.handle = handle;
        metadata.twoFactorEnabled = twoFactorEnabled;
      } else if (domain === "digital_resource") {
        if (assetType) metadata.assetType = assetType;
        if (snippet) metadata.snippet = snippet;
      }

      await onSave(
        {
          domain,
          title: title.trim(),
          subtitle: subtitle.trim(),
          url: url.trim(),
          localPath: localPath.trim(),
          launchUri: launchUri.trim(),
          status,
          isPinned,
          accentColor,
          tags: tagsRaw.split(",").map((t) => t.trim()).filter(Boolean),
          notes: notes.trim(),
          metadata,
        },
        editingItem?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save item.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingItem ? `Edit ${editingItem.title}` : "Add to Workspace"}
      description="Organize apps, websites, projects, games, courses, social profiles, or bookmarks."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FieldWrapper label="Category">
            <Select value={domain} onChange={(e) => setDomain(e.target.value as ResourceDomain)}>
              {RESOURCE_DOMAINS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </Select>
          </FieldWrapper>

          <FieldWrapper label="Status">
            <Select value={status} onChange={(e) => setStatus(e.target.value as ResourceItem["status"])}>
              <option value="active">Active</option>
              <option value="in_progress">In Progress</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </Select>
          </FieldWrapper>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FieldWrapper label="Title *">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Linear, Figma, Cyberpunk 2077"
            />
          </FieldWrapper>
          <FieldWrapper label="Subtitle">
            <Input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Short one-line summary"
            />
          </FieldWrapper>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FieldWrapper label="Web URL">
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="font-mono-tech text-xs"
            />
          </FieldWrapper>
          <FieldWrapper label="Protocol Launch URI">
            <Input
              value={launchUri}
              onChange={(e) => setLaunchUri(e.target.value)}
              placeholder="steam://... or vscode://file/..."
              className="font-mono-tech text-xs"
            />
          </FieldWrapper>
        </div>

        <FieldWrapper label="Local Folder Path (Optional)">
          <Input
            value={localPath}
            onChange={(e) => setLocalPath(e.target.value)}
            placeholder="E:\Ansh\Projects\..."
            className="font-mono-tech text-xs"
          />
        </FieldWrapper>

        {domain === "software_project" && (
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/75 p-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <FieldWrapper label="Tech Stack (comma separated)">
                <Input value={stackRaw} onChange={(e) => setStackRaw(e.target.value)} placeholder="Next.js, TypeScript, SQLite" />
              </FieldWrapper>
            </div>
            <FieldWrapper label="Port / Progress %">
              <div className="flex gap-2">
                <Input value={devPort} onChange={(e) => setDevPort(e.target.value)} placeholder="3000" className="font-mono-tech" />
                <Input type="number" min={0} max={100} value={progress} onChange={(e) => setProgress(Number(e.target.value))} className="font-mono-tech" />
              </div>
            </FieldWrapper>
          </div>
        )}

        {(domain === "browser_game" || domain === "pc_game") && (
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/75 p-4 sm:grid-cols-3">
            <FieldWrapper label="Platform">
              <Input value={platform} onChange={(e) => setPlatform(e.target.value)} placeholder="Steam / Web" />
            </FieldWrapper>
            <FieldWrapper label="Genre">
              <Input value={genre} onChange={(e) => setGenre(e.target.value)} placeholder="RPG / Strategy" />
            </FieldWrapper>
            <FieldWrapper label="Playtime (hrs)">
              <Input type="number" step="0.5" value={playtimeHours} onChange={(e) => setPlaytimeHours(e.target.value)} />
            </FieldWrapper>
          </div>
        )}

        {(domain === "online_course" || domain === "learning_resource") && (
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/75 p-4 sm:grid-cols-3">
            <FieldWrapper label="Provider">
              <Input value={provider} onChange={(e) => setProvider(e.target.value)} placeholder="MIT OCW / Udemy" />
            </FieldWrapper>
            {domain === "online_course" && (
              <>
                <FieldWrapper label="Completed">
                  <Input type="number" min={0} value={lessonsCompleted} onChange={(e) => setLessonsCompleted(Number(e.target.value))} />
                </FieldWrapper>
                <FieldWrapper label="Total Lessons">
                  <Input type="number" min={1} value={lessonsTotal} onChange={(e) => setLessonsTotal(Number(e.target.value))} />
                </FieldWrapper>
              </>
            )}
          </div>
        )}

        {domain === "social_account" && (
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/75 p-4 sm:grid-cols-2">
            <FieldWrapper label="Handle">
              <Input value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="@ansh" className="font-mono-tech" />
            </FieldWrapper>
            <label className="flex items-center gap-2 pt-6 text-xs text-[var(--text-primary)] cursor-pointer">
              <input type="checkbox" checked={twoFactorEnabled} onChange={(e) => setTwoFactorEnabled(e.target.checked)} className="h-4 w-4 accent-[#A855F7]" />
              2FA Enabled
            </label>
          </div>
        )}

        {domain === "digital_resource" && (
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/75 p-4">
            <FieldWrapper label="Asset Type">
              <Input value={assetType} onChange={(e) => setAssetType(e.target.value)} placeholder="UI Kit / Prompt / Shader" />
            </FieldWrapper>
            <FieldWrapper label="Snippet">
              <Textarea rows={2} value={snippet} onChange={(e) => setSnippet(e.target.value)} className="font-mono-tech text-xs" />
            </FieldWrapper>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FieldWrapper label="Tags (comma separated)">
            <Input value={tagsRaw} onChange={(e) => setTagsRaw(e.target.value)} placeholder="design, daily, ai" />
          </FieldWrapper>
          <div className="flex items-end justify-between gap-4 pb-1">
            <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
              <input type="checkbox" checked={isPinned} onChange={(e) => setIsPinned(e.target.checked)} className="h-4 w-4 accent-[#A855F7]" />
              Pin to Quick Access
            </label>
            <div className="flex items-center gap-2">
              {["#A855F7", "#7C3AED", "#E6D3B8"].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAccentColor(c)}
                  aria-label={`Select accent ${c}`}
                  className={`h-5 w-5 rounded-full border-2 transition ${accentColor === c ? "border-white scale-110" : "border-transparent opacity-60"}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>

        <FieldWrapper label="Notes">
          <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Context or shortcuts..." />
        </FieldWrapper>

        {error && <p className="text-xs text-rose-400" role="alert">{error}</p>}

        <div className="flex justify-end gap-2 border-t border-white/[0.08] pt-4">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {editingItem ? "Save Changes" : "Create Resource"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
