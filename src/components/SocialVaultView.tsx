"use client";

import React, { useState } from "react";
import {
  ArrowUpRight,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Shield,
  ShieldCheck,
  Trash2,
  Unlock,
} from "lucide-react";
import { VaultItemSummary } from "@/lib/types";
import { useWorkspace } from "./WorkspaceContext";
import { Badge, Button, Card, Input, PageHeader, Select } from "./ui/primitives";

export function SocialVaultView() {
  const {
    resources,
    launchResource,
    notify,
    vaultStatus,
    vaultSummaries,
    vaultDecrypted,
    refreshVault,
  } = useWorkspace();

  const socials = resources.filter((r) => r.domain === "social_account");

  const [passphrase, setPassphrase] = useState("");
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [newLabel, setNewLabel] = useState("");
  const [newUser, setNewUser] = useState("");
  const [newSecret, setNewSecret] = useState("");
  const [newCategory, setNewCategory] = useState<VaultItemSummary["category"]>("api_key");

  const runVaultAction = async (payload: Record<string, unknown>) => {
    setVaultError(null);
    const res = await fetch("/api/vault", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setVaultError(data.error || "Vault action failed");
      return false;
    }
    await refreshVault();
    return true;
  };

  const handleInitOrUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await runVaultAction({
      action: vaultStatus.initialized ? "unlock" : "init",
      passphrase,
    });
    if (ok) {
      setPassphrase("");
      notify(vaultStatus.initialized ? "Encrypted Vault unlocked" : "Master passphrase configured");
    }
  };

  const handleAddSecret = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await runVaultAction({
      action: "create",
      label: newLabel,
      category: newCategory,
      username: newUser,
      secretValue: newSecret,
    });
    if (ok) {
      setNewLabel("");
      setNewUser("");
      setNewSecret("");
      notify("Secret encrypted with AES-256-GCM");
    }
  };

  const handleDeleteSecret = async (id: string) => {
    await fetch(`/api/vault?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await refreshVault();
    notify("Vault entry deleted");
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Identity & Security"
        title="Social Hub & Personal Vault"
        description="Official creator identity channels, 2FA posture matrix, and your master-passphrase encrypted vault."
        actions={
          <Badge tone="accent">
            <ShieldCheck className="h-3 w-3" /> Zero-Trust Sealed
          </Badge>
        }
      />

      {socials.length > 0 && (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {socials.map((s) => (
          <Card key={s.id} variant="interactive" className="flex flex-col justify-between p-5">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] font-heading text-xs font-bold text-[var(--accent-primary)]">
                    {s.title.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="type-card">{s.title}</h3>
                    {s.metadata.handle && (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(s.metadata.handle!);
                          notify(`Copied ${s.metadata.handle}`);
                        }}
                        className="inline-flex items-center gap-1 font-mono-tech text-xs text-[var(--accent-cyan)] hover:underline cursor-pointer"
                      >
                        {s.metadata.handle} <Copy className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
                <Badge tone={s.metadata.twoFactorEnabled ? "success" : "warning"}>
                  <ShieldCheck className="h-3 w-3" />
                  {s.metadata.twoFactorEnabled ? "2FA On" : "Check 2FA"}
                </Badge>
              </div>
              <p className="mt-3 type-support">{s.subtitle}</p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
              <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                VERIFIED PROFILE
              </span>
              <Button
                variant="secondary"
                size="sm"
                rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
                onClick={() => void launchResource(s, "web")}
              >
                Open
              </Button>
            </div>
          </Card>
        ))}
      </div>
      )}

      {/* Encrypted Vault Panel */}
      <Card variant="elevated" className="p-6">
        <div className="mb-5 flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--accent-lavender)]/30 bg-[var(--accent-lavender)]/15 text-[var(--accent-lavender)]">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h2 className="type-section">AES-256-GCM Personal Vault</h2>
              <p className="type-meta">
                {!vaultStatus.initialized
                  ? "Uninitialized • Create a Master Passphrase (min 6 chars)"
                  : vaultStatus.unlocked
                    ? `Unlocked • ${vaultStatus.entryCount} encrypted entries`
                    : `Locked • ${vaultStatus.entryCount} encrypted entries protected`}
              </p>
            </div>
          </div>

          {vaultStatus.unlocked && (
            <Button
              variant="destructive"
              size="sm"
              leftIcon={<Lock className="h-3.5 w-3.5" />}
              onClick={() => void runVaultAction({ action: "lock" })}
            >
              Lock Vault
            </Button>
          )}
        </div>

        {!vaultStatus.unlocked ? (
          <form onSubmit={handleInitOrUnlock} className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--accent-lavender)]" />
              <Input
                type="password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder={
                  vaultStatus.initialized
                    ? "Enter master passphrase to decrypt..."
                    : "Create your master passphrase (min 6 chars)..."
                }
                className="pl-9"
              />
            </div>
            <Button type="submit" leftIcon={<Unlock className="h-3.5 w-3.5" />}>
              {vaultStatus.initialized ? "Unlock Vault" : "Initialize Vault"}
            </Button>
          </form>
        ) : (
          <div className="space-y-5">
            <form
              onSubmit={handleAddSecret}
              className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 md:grid-cols-5"
            >
              <Input value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="Label (e.g. OpenAI Key)" />
              <Select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as VaultItemSummary["category"])}
              >
                <option value="api_key">API Key</option>
                <option value="credential">Credential</option>
                <option value="social_recovery">Recovery Code</option>
                <option value="ssh_note">SSH / Note</option>
                <option value="license">License</option>
              </Select>
              <Input value={newUser} onChange={(e) => setNewUser(e.target.value)} placeholder="Username / Account" />
              <Input
                type="password"
                value={newSecret}
                onChange={(e) => setNewSecret(e.target.value)}
                placeholder="Secret token"
                className="font-mono-tech"
              />
              <Button type="submit">Encrypt &amp; Save</Button>
            </form>

            <div className="space-y-2">
              {(vaultDecrypted ?? []).length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--text-secondary)]">
                  Vault unlocked and empty. Add your first encrypted secret above.
                </p>
              ) : (
                (vaultDecrypted ?? []).map((entry) => {
                  const visible = Boolean(revealedIds[entry.id]);
                  return (
                    <div
                      key={entry.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-3 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="type-card">{entry.label}</span>
                          <Badge tone="violet">{entry.category}</Badge>
                        </div>
                        {entry.username && <div className="type-meta mt-0.5">{entry.username}</div>}
                      </div>

                      <div className="flex items-center gap-2">
                        <code className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1 font-mono-tech text-xs text-[var(--accent-cyan)]">
                          {visible ? entry.secretValue : "••••••••••••"}
                        </code>
                        <button
                          type="button"
                          onClick={() => setRevealedIds((p) => ({ ...p, [entry.id]: !p[entry.id] }))}
                          aria-label="Toggle visibility"
                          className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(entry.secretValue);
                            notify(`Copied ${entry.label}`);
                          }}
                          aria-label="Copy secret"
                          className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:text-[var(--accent-cyan)] cursor-pointer"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteSecret(entry.id)}
                          aria-label="Delete secret"
                          className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {vaultError && (
          <p className="mt-3 text-xs text-rose-400" role="alert">
            {vaultError}
          </p>
        )}
        {!vaultStatus.unlocked && vaultSummaries.length > 0 && (
          <p className="mt-3 type-meta">Protected records: {vaultSummaries.map((s) => s.label).join(" • ")}</p>
        )}
      </Card>
    </div>
  );
}
