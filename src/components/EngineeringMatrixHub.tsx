"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Copy,
  Database,
  FileCode2,
  Flag,
  HardDriveDownload,
  KeyRound,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Terminal,
  Trash2,
} from "lucide-react";
import { ENGINEERING_MATRIX, MATRIX_CATEGORIES, MatrixCategory } from "@/lib/engineering-matrix";
import {
  ApiKeyRecord,
  BackupRecord,
  FeatureFlagRecord,
  ResourceItem,
  SecurityAuditRecord,
} from "@/lib/types";
import { StructuredLogEntry } from "@/lib/logger";

interface SecurityPayload {
  schemaVersion: string;
  apiKeys: ApiKeyRecord[];
  auditLogs: SecurityAuditRecord[];
  featureFlags: FeatureFlagRecord[];
  trashedResources: ResourceItem[];
  backups: BackupRecord[];
  checklist: Record<string, { checked: boolean; notes: string }>;
  structuredLogs: StructuredLogEntry[];
}

interface HealthPayload {
  ok: boolean;
  version: string;
  schemaVersion: string;
  uptimeSeconds: number;
  memoryRssMb: number;
  backupsCount: number;
  circuitBreaker: { state: string; consecutiveFailures: number };
}

interface EngineeringMatrixHubProps {
  onNotify: (msg: string) => void;
  onResourcesChanged: () => Promise<void>;
}

const API_DOCS = [
  { method: "GET", path: "/api/health", desc: "Liveness, schema version, memory RSS, circuit breaker & backup count" },
  { method: "GET / POST", path: "/api/resources", desc: "List or create resources across 12 domains (Idempotency-Key supported)" },
  { method: "PATCH / DELETE", path: "/api/resources/:id", desc: "Allowlisted field update (anti-mass-assignment) & soft delete" },
  { method: "POST", path: "/api/resources/:id/launch", desc: "Atomic launch telemetry + path-traversal-checked local folder bridge" },
  { method: "GET / POST / DELETE", path: "/api/vault", desc: "AES-256-GCM vault init, scrypt unlock (with brute-force lockout), passphrase rotation" },
  { method: "GET / POST", path: "/api/security", desc: "Audit logs, salted API key lifecycle, feature flags, Trash restore & backups" },
  { method: "GET / POST", path: "/api/export & /api/import", desc: "Full JSON workspace backup export and validated schema merge" },
];

export function EngineeringMatrixHub({ onNotify, onResourcesChanged }: EngineeringMatrixHubProps) {
  const [tab, setTab] = useState<"matrix" | "keys" | "audit" | "trash" | "flags">("matrix");
  const [category, setCategory] = useState<MatrixCategory | "all">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "implemented" | "configured" | "reference">("all");
  const [query, setQuery] = useState("");

  const [sec, setSec] = useState<SecurityPayload | null>(null);
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [newKeyName, setNewKeyName] = useState("");
  const [revealedKey, setRevealedKey] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [secRes, healthRes] = await Promise.all([fetch("/api/security"), fetch("/api/health")]);
    if (secRes.ok) setSec((await secRes.json()) as SecurityPayload);
    if (healthRes.ok) setHealth((await healthRes.json()) as HealthPayload);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredConcepts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ENGINEERING_MATRIX.filter((c) => {
      if (category !== "all" && c.category !== category) return false;
      if (statusFilter !== "all" && c.akiStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.akiEvidence.toLowerCase().includes(q)
      );
    });
  }, [category, statusFilter, query]);

  const implementedCount = ENGINEERING_MATRIX.filter((c) => c.akiStatus === "implemented").length;
  const configuredCount = ENGINEERING_MATRIX.filter((c) => c.akiStatus === "configured").length;

  const runAction = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/security", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as Record<string, unknown>;
    if (!res.ok) {
      onNotify(String(data.error ?? "Action failed"));
      return null;
    }
    await loadData();
    return data;
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    const data = await runAction({ action: "create_api_key", name: newKeyName.trim() });
    if (data?.rawKey) {
      setRevealedKey(String(data.rawKey));
      setNewKeyName("");
      onNotify("API key created (copy it now—only hashed copy is stored)");
    }
  };

  const handleRotateKey = async (id: string) => {
    const data = await runAction({ action: "rotate_api_key", id });
    if (data?.rawKey) {
      setRevealedKey(String(data.rawKey));
      onNotify("API key rotated cleanly");
    }
  };

  const handleToggleChecklist = async (id: string, currentlyChecked: boolean) => {
    await runAction({ action: "toggle_checklist", id, checked: !currentlyChecked });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[var(--text-primary)]">
            Engineering, Security &amp; System Readiness
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Full {ENGINEERING_MATRIX.length}-control production engineering &amp; AppSec matrix audited against AKI,
            plus live API keys, audit logs, soft-delete recovery, backups &amp; feature flags.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2 text-xs text-[var(--text-primary)] hover:border-[var(--accent-primary)]/40 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[var(--accent-cyan)]" /> Refresh Telemetry
        </button>
      </div>

      {/* Live System Telemetry Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="aki-card p-4">
          <div className="font-mono-tech text-[10px] uppercase text-[var(--text-secondary)]">Controls Enforced</div>
          <div className="mt-1 font-heading text-2xl font-bold text-[var(--accent-cyan)]">
            {implementedCount + configuredCount}/{ENGINEERING_MATRIX.length}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
            {implementedCount} active • {configuredCount} configured
          </div>
        </div>

        <div className="aki-card p-4">
          <div className="font-mono-tech text-[10px] uppercase text-[var(--text-secondary)]">DB Schema</div>
          <div className="mt-1 font-mono-tech text-sm font-bold text-[var(--text-primary)] truncate">
            {health?.schemaVersion ?? sec?.schemaVersion ?? "002"}
          </div>
          <div className="mt-1 text-[11px] text-[var(--accent-primary)]">WAL + Migrations</div>
        </div>

        <div className="aki-card p-4">
          <div className="font-mono-tech text-[10px] uppercase text-[var(--text-secondary)]">Uptime &amp; RSS</div>
          <div className="mt-1 font-heading text-2xl font-bold text-[var(--text-primary)]">
            {health ? `${health.uptimeSeconds}s` : "--"}
          </div>
          <div className="mt-0.5 font-mono-tech text-[11px] text-[var(--text-secondary)]">
            {health ? `${health.memoryRssMb} MB` : "Checking..."}
          </div>
        </div>

        <div className="aki-card p-4">
          <div className="font-mono-tech text-[10px] uppercase text-[var(--text-secondary)]">Circuit Breaker</div>
          <div className="mt-1 font-heading text-xl font-bold text-emerald-400 uppercase">
            {health?.circuitBreaker.state ?? "closed"}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">v{health?.version ?? "1.1.0"} SemVer</div>
        </div>

        <div className="aki-card p-4">
          <div className="font-mono-tech text-[10px] uppercase text-[var(--text-secondary)]">Trash &amp; Backups</div>
          <div className="mt-1 font-heading text-2xl font-bold text-[var(--text-primary)]">
            {sec?.trashedResources.length ?? 0} / {sec?.backups.length ?? 0}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--accent-lavender)]">Soft-deleted / Snapshots</div>
        </div>
      </div>

      {/* Module Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3">
        {[
          { id: "matrix" as const, label: `Readiness Matrix (${ENGINEERING_MATRIX.length})`, icon: ShieldCheck },
          { id: "keys" as const, label: "API Keys & Rotation", icon: KeyRound },
          { id: "audit" as const, label: "Audit & Structured Logs", icon: Activity },
          { id: "trash" as const, label: "Soft-Delete Trash & Backups", icon: Database },
          { id: "flags" as const, label: "Feature Flags & API Docs", icon: Flag },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
                tab === t.id
                  ? "bg-[var(--accent-primary)]/18 text-[var(--text-primary)] border border-[var(--accent-primary)]/40"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Icon className="h-3.5 w-3.5 text-[var(--accent-cyan)]" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: FULL ENGINEERING & SECURITY MATRIX */}
      {tab === "matrix" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setCategory("all")}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  category === "all"
                    ? "bg-[var(--accent-primary)]/18 text-[var(--text-primary)] border border-[var(--accent-primary)]/40"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
                }`}
              >
                All ({ENGINEERING_MATRIX.length})
              </button>
              {MATRIX_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    category === cat.id
                      ? "bg-[var(--accent-primary)]/18 text-[var(--text-primary)] border border-[var(--accent-primary)]/40"
                      : "border border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 font-mono-tech text-xs text-[var(--text-primary)] outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="implemented">Implemented</option>
                <option value="configured">Configured</option>
                <option value="reference">Architecture Ref</option>
              </select>

              <div className="relative w-56">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--text-secondary)]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter controls..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {filteredConcepts.map((c) => {
              const checked = sec?.checklist[c.id]?.checked ?? c.akiStatus === "implemented";
              const badgeCls =
                c.akiStatus === "implemented"
                  ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                  : c.akiStatus === "configured"
                    ? "bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] border-[var(--accent-primary)]/30"
                    : "bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]";

              return (
                <article key={c.id} className="aki-card flex flex-col justify-between p-4">
                  <div>
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <span className={`rounded-full border px-2 py-0.5 font-mono-tech text-[10px] ${badgeCls}`}>
                        {c.akiStatus === "implemented"
                          ? "Active in AKI"
                          : c.akiStatus === "configured"
                            ? "Configured"
                            : "Cloud / Ref"}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleToggleChecklist(c.id, checked)}
                        title="Toggle personal mastery / review check"
                        className={`rounded-lg p-1 transition cursor-pointer ${
                          checked ? "text-[var(--accent-cyan)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </button>
                    </div>
                    <h3 className="font-heading text-base font-semibold text-[var(--text-primary)]">{c.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{c.summary}</p>
                  </div>
                  <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/80 px-3 py-2 font-mono-tech text-[11px] text-[var(--accent-cyan)]">
                    {c.akiEvidence}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: API KEYS & SECRET ROTATION */}
      {tab === "keys" && (
        <div className="aki-surface space-y-5 p-6">
          <div>
            <h2 className="font-heading text-lg font-bold text-[var(--text-primary)]">Scoped API Keys &amp; Key Rotation</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Keys are salted and hashed with SHA-256 at rest. Plaintext tokens are shown once upon creation or rotation.
            </p>
          </div>

          <form onSubmit={handleCreateKey} className="flex flex-col gap-3 sm:flex-row">
            <input
              value={newKeyName}
              onChange={(e) => setNewKeyName(e.target.value)}
              placeholder="Key name (e.g., Local CLI Automation)"
              className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
            />
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#A855F7] px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
            >
              Generate API Key
            </button>
          </form>

          {revealedKey && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan)]/10 px-4 py-3">
              <div className="min-w-0">
                <div className="font-mono-tech text-[10px] uppercase text-[var(--accent-cyan)]">
                  Copy Now — Shown Once
                </div>
                <code className="block truncate font-mono-tech text-xs text-[var(--text-primary)]">{revealedKey}</code>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(revealedKey);
                  onNotify("Copied API key");
                }}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs text-[var(--text-primary)] cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="space-y-2.5">
            {(sec?.apiKeys ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-secondary)]">No API keys generated yet.</p>
            ) : (
              (sec?.apiKeys ?? []).map((k) => (
                <div
                  key={k.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/80 px-4 py-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-heading text-sm font-semibold text-[var(--text-primary)]">{k.name}</span>
                      <code className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono-tech text-[11px] text-[var(--accent-cyan)]">
                        {k.keyPrefix}...
                      </code>
                      {k.revokedAt && (
                        <span className="rounded bg-rose-500/15 px-2 py-0.5 font-mono-tech text-[10px] text-rose-400">
                          Revoked
                        </span>
                      )}
                    </div>
                    <div className="mt-1 font-mono-tech text-[10px] text-[var(--text-secondary)]">
                      Scopes: {k.scopes.join(", ")} • Created {new Date(k.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  {!k.revokedAt && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleRotateKey(k.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/10 px-3 py-1.5 text-xs text-[var(--text-primary)] cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" /> Rotate
                      </button>
                      <button
                        type="button"
                        onClick={() => void runAction({ action: "revoke_api_key", id: k.id })}
                        className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-400 cursor-pointer"
                      >
                        Revoke
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: AUDIT LOGS & STRUCTURED LOGS */}
      {tab === "audit" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="aki-surface p-6">
            <h2 className="mb-4 font-heading text-base font-semibold text-[var(--text-primary)]">Security Audit Trail</h2>
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {(sec?.auditLogs ?? []).length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-secondary)]">No security audit events recorded yet.</p>
              ) : (
                (sec?.auditLogs ?? []).map((a) => (
                  <div
                    key={a.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/80 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tech text-[var(--accent-cyan)]">{a.action}</span>
                      <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                        {new Date(a.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[var(--text-primary)]">
                      {a.target} {a.details ? `— ${a.details}` : ""}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="aki-surface p-6">
            <h2 className="mb-4 flex items-center gap-2 font-heading text-base font-semibold text-[var(--text-primary)]">
              <Terminal className="h-4 w-4 text-[var(--accent-lavender)]" /> Structured JSON Telemetry Buffer
            </h2>
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {(sec?.structuredLogs ?? []).length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-secondary)]">Trigger a vault, key, or backup action to inspect live JSON logs.</p>
              ) : (
                (sec?.structuredLogs ?? []).map((log, i) => (
                  <pre
                    key={`${log.traceId}-${i}`}
                    className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3 font-mono-tech text-[11px] text-[var(--text-secondary)]"
                  >
                    {JSON.stringify(log)}
                  </pre>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SOFT-DELETE TRASH & BACKUPS */}
      {tab === "trash" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="aki-surface p-6">
            <h2 className="mb-2 font-heading text-base font-semibold text-[var(--text-primary)]">
              Soft-Delete Recovery Trash
            </h2>
            <p className="mb-4 text-xs text-[var(--text-secondary)]">
              Deleted resources are soft-deleted (`deleted_at`) so you can restore or permanently purge them.
            </p>
            <div className="space-y-2.5">
              {(sec?.trashedResources ?? []).length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-secondary)]">Trash is empty.</p>
              ) : (
                (sec?.trashedResources ?? []).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/80 px-4 py-3"
                  >
                    <div>
                      <div className="text-sm font-medium text-[var(--text-primary)]">{item.title}</div>
                      <div className="font-mono-tech text-[10px] text-[var(--text-secondary)]">{item.domain}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await runAction({ action: "restore_resource", id: item.id });
                          await onResourcesChanged();
                          onNotify(`Restored ${item.title}`);
                        }}
                        className="rounded-lg border border-[var(--accent-cyan)]/35 bg-[var(--accent-cyan)]/10 px-3 py-1 text-xs text-[var(--accent-cyan)] cursor-pointer"
                      >
                        Restore
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await runAction({ action: "purge_resource", id: item.id });
                          onNotify(`Purged ${item.title}`);
                        }}
                        className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="aki-surface space-y-4 p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-heading text-base font-semibold text-[var(--text-primary)]">Disk Snapshot Backups</h2>
                <p className="text-xs text-[var(--text-secondary)]">Persisted to local `data/backups/` directory.</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await runAction({ action: "create_backup" });
                  onNotify("Snapshot backup saved to disk");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#A855F7] px-3.5 py-2 text-xs font-medium text-white cursor-pointer"
              >
                <HardDriveDownload className="h-3.5 w-3.5" /> Create Snapshot
              </button>
            </div>

            <div className="space-y-2">
              {(sec?.backups ?? []).length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-secondary)]">No snapshots on disk yet.</p>
              ) : (
                (sec?.backups ?? []).map((b) => (
                  <div
                    key={b.filename}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/80 px-4 py-2.5 font-mono-tech text-xs"
                  >
                    <span className="truncate text-[var(--text-primary)]">{b.filename}</span>
                    <span className="shrink-0 text-[var(--accent-cyan)]">{Math.round(b.sizeBytes / 1024)} KB</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: FEATURE FLAGS & API DOCUMENTATION */}
      {tab === "flags" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="aki-surface space-y-3 p-6">
            <h2 className="font-heading text-base font-semibold text-[var(--text-primary)]">Runtime Feature Flags</h2>
            {(sec?.featureFlags ?? []).map((flag) => (
              <label
                key={flag.key}
                className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/80 px-4 py-3 cursor-pointer"
              >
                <div>
                  <div className="font-mono-tech text-xs font-semibold text-[var(--text-primary)]">{flag.key}</div>
                  <div className="text-xs text-[var(--text-secondary)]">{flag.description}</div>
                </div>
                <input
                  type="checkbox"
                  checked={flag.enabled}
                  onChange={() => void runAction({ action: "toggle_flag", key: flag.key, enabled: !flag.enabled })}
                  className="h-4 w-4 accent-[#A855F7]"
                />
              </label>
            ))}
          </div>

          <div className="aki-surface space-y-3 p-6">
            <div className="flex items-center gap-2">
              <FileCode2 className="h-4 w-4 text-[var(--accent-cyan)]" />
              <h2 className="font-heading text-base font-semibold text-[var(--text-primary)]">Versioned REST API Reference (v1.1.0)</h2>
            </div>
            <div className="space-y-2">
              {API_DOCS.map((doc) => (
                <div key={doc.path} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/80 p-3">
                  <div className="flex items-center gap-2 font-mono-tech text-xs">
                    <span className="rounded bg-[var(--accent-primary)]/20 px-2 py-0.5 text-[var(--accent-primary)]">{doc.method}</span>
                    <span className="text-[var(--text-primary)]">{doc.path}</span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{doc.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
