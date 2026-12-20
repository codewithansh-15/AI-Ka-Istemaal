"use client";

import React, { useRef, useState } from "react";
import { Download, Palette, RotateCcw, Save, Shield, Sparkles, Upload } from "lucide-react";
import { BRAND_ASSETS } from "@/lib/brand-svg";
import { WorkspaceSettings } from "@/lib/types";
import { AkiLogo } from "./AkiLogo";
import { Button, Card, FieldWrapper, Input, PageHeader } from "./ui/primitives";

interface SettingsBrandStudioProps {
  settings: WorkspaceSettings;
  onSaveSettings: (patch: Partial<WorkspaceSettings>) => Promise<void>;
  onImportDone: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function SettingsBrandStudio({
  settings,
  onSaveSettings,
  onImportDone,
  onNotify,
}: SettingsBrandStudioProps) {
  const [displayName, setDisplayName] = useState(settings.displayName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [localLauncherEnabled, setLocalLauncherEnabled] = useState(settings.localLauncherEnabled);
  const [replayCount, setReplayCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings({
        displayName: displayName.trim() || "Ansh",
        tagline: tagline.trim() || "Your Entire Digital World. One Command Center.",
        localLauncherEnabled,
      });
      onNotify("Workspace preferences saved");
    } finally {
      setSaving(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const data = (await res.json()) as { importedResources?: number; importedTasks?: number; error?: string };
      if (!res.ok) throw new Error(data.error || "Import failed");
      await onImportDone();
      onNotify(`Imported ${data.importedResources ?? 0} resources & ${data.importedTasks ?? 0} tasks`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Invalid JSON backup file");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Preferences & Identity"
        title="Settings & Brand Studio"
        description="Configure workspace personalization, portable JSON backups, and inspect or download all 8 AKI logo variations."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
              <Palette className="h-4 w-4 text-[var(--accent-primary)]" />
              <h2 className="type-section">Workspace Personalization</h2>
            </div>

            <FieldWrapper label="Owner Display Name">
              <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            </FieldWrapper>

            <FieldWrapper label="Command Center Tagline">
              <Input value={tagline} onChange={(e) => setTagline(e.target.value)} />
            </FieldWrapper>

            <label className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-3 text-sm text-[var(--text-primary)] cursor-pointer">
              <span>Local Folder &amp; Explorer Launcher Bridge</span>
              <input
                type="checkbox"
                checked={localLauncherEnabled}
                onChange={(e) => setLocalLauncherEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#A855F7]"
              />
            </label>

            <Button type="submit" loading={saving} leftIcon={<Save className="h-4 w-4" />}>
              Save Preferences
            </Button>
          </form>
        </Card>

        <Card className="flex flex-col justify-between space-y-5 p-6">
          <div>
            <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
              <Shield className="h-4 w-4 text-[var(--accent-cyan)]" />
              <h2 className="type-section">Data Portability &amp; Backups</h2>
            </div>
            <p className="mt-3 type-support leading-relaxed">
              Your workspace is stored locally in SQLite (<code className="font-mono-tech text-[var(--accent-cyan)]">data/aki.db</code>).
              Export a portable JSON backup anytime or merge an exported snapshot back in. Encrypted vault secrets remain
              strictly local and are excluded from plaintext JSON exports.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <a href="/api/export" download className="block">
              <Button variant="secondary" className="w-full" leftIcon={<Download className="h-4 w-4 text-[var(--accent-cyan)]" />}>
                Export JSON Backup
              </Button>
            </a>

            <Button
              variant="outline"
              leftIcon={<Upload className="h-4 w-4 text-[var(--accent-lavender)]" />}
              onClick={() => fileInputRef.current?.click()}
            >
              Import Backup JSON
            </Button>
            <input ref={fileInputRef} type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 font-mono-tech text-[11px] text-[var(--text-secondary)]">
            <div>DESIGN TOKENS: #090612 • #100B1D • #151026 • #F5EFE6</div>
            <div className="mt-1">ACCENTS: #A855F7 • #7C3AED • #E6D3B8 • #C084FC</div>
            <div className="mt-1">FONTS: Space Grotesk • Inter • Geist Mono</div>
          </div>
        </Card>
      </div>

      {/* Animated Logo Reveal Stage */}
      <Card variant="elevated" className="p-6">
        <div className="mb-4 flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--accent-cyan)]" />
            <div>
              <h2 className="type-section">AKI Official Crest — Reveal Stage</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Official AI Ka Istemaal brand emblem with metallic purple crest and warm beige contrast.
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={() => setReplayCount((c) => c + 1)}
          >
            Replay Reveal
          </Button>
        </div>

        <div className="flex min-h-[150px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[#090612] p-8">
          <AkiLogo key={replayCount} variant="primary" tone="dark" size={60} animated />
        </div>
      </Card>

      {/* Official Brand Asset Suite */}
      <section className="space-y-4">
        <div>
          <h2 className="type-section">Official Brand Asset Suite (8 Variations)</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            All variations generated from the official AI Ka Istemaal identity as vector SVG and high-DPI transparent PNG.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {BRAND_ASSETS.map((asset) => {
            const isLightCard = asset.tone === "light" || asset.tone === "mono-black";
            return (
              <Card key={asset.id} variant="interactive" className="flex flex-col justify-between p-4">
                <div>
                  <div
                    className={`flex h-28 items-center justify-center rounded-xl border p-4 ${
                      isLightCard ? "border-[#D6C3AA] bg-[#F5EFE6]" : "border-[var(--border-subtle)] bg-[#090612]"
                    }`}
                  >
                    <AkiLogo
                      variant={asset.variant}
                      tone={asset.tone}
                      size={asset.variant === "primary" ? 34 : 48}
                      showTagline={false}
                    />
                  </div>
                  <h3 className="mt-3 type-card text-sm">{asset.label}</h3>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{asset.description}</p>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <a
                    href={asset.svgFile}
                    download
                    className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-1.5 text-center font-mono-tech text-[11px] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                  >
                    SVG
                  </a>
                  <a
                    href={asset.pngFile}
                    download
                    className="flex-1 rounded-lg border border-[var(--accent-primary)]/35 bg-[var(--accent-primary)]/14 py-1.5 text-center font-mono-tech text-[11px] text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/22"
                  >
                    PNG
                  </a>
                </div>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
