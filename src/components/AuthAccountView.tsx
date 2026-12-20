"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCircle2, KeyRound, LogOut, Mail, ShieldCheck, Trash2, UserCheck } from "lucide-react";
import { AuthUserProfile, NotificationItem } from "@/lib/types";
import { useWorkspace } from "./WorkspaceContext";
import { Badge, Button, Card, FieldWrapper, Input, PageHeader, Tabs } from "./ui/primitives";

export function AuthAccountView() {
  const { notify } = useWorkspace();
  const [user, setUser] = useState<AuthUserProfile | null>(null);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [mode, setMode] = useState<"login" | "register" | "magic" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [previewToken, setPreviewToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadState = useCallback(async () => {
    const [authRes, extraRes] = await Promise.all([fetch("/api/auth"), fetch("/api/workspace-extras")]);
    if (authRes.ok) {
      const a = (await authRes.json()) as { user: AuthUserProfile | null; supabaseConfigured: boolean };
      setUser(a.user);
      setSupabaseConfigured(a.supabaseConfigured);
    }
    if (extraRes.ok) {
      const ex = (await extraRes.json()) as { notifications: NotificationItem[] };
      setNotifications(ex.notifications);
    }
  }, []);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  const submitAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      let payload: Record<string, unknown> = {};
      if (mode === "login") payload = { action: "login", email, password };
      else if (mode === "register") payload = { action: "register", email, password, displayName };
      else if (mode === "magic") {
        payload = tokenInput
          ? { action: "verify_magic_link", token: tokenInput }
          : { action: "request_magic_link", email };
      } else if (mode === "reset") {
        payload = tokenInput
          ? { action: "reset_password", token: tokenInput, newPassword: password }
          : { action: "request_password_reset", email };
      }

      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string; localPreviewToken?: string | null; reset?: boolean };
      if (!res.ok) throw new Error(data.error || "Authentication failed");

      if (data.localPreviewToken) {
        setPreviewToken(data.localPreviewToken);
        setTokenInput(data.localPreviewToken);
        notify("Single-use 15-minute token issued");
      } else if (data.reset) {
        notify("Password reset complete — please sign in");
        setMode("login");
        setTokenInput("");
        setPassword("");
      } else {
        notify("Session authenticated via HttpOnly cookie");
      }
      await loadState();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    await loadState();
    notify("Session signed out & revoked");
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_account", password: deletePassword }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Unable to delete account");
      setDeletePassword("");
      setConfirmDeleteOpen(false);
      notify("Account and personal AI data permanently deleted");
      await loadState();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusy(false);
    }
  };

  const markRead = async (id: string) => {
    await fetch("/api/workspace-extras", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "read_notification", id }),
    });
    await loadState();
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Identity & Notifications"
        title="Account, Sessions & Notifications"
        description="Salted scrypt authentication, signed HttpOnly session cookies, magic-link / password reset flows, and workspace alerts."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[var(--accent-primary)]" />
              <h2 className="type-section">Authentication &amp; Session</h2>
            </div>
            <Badge tone={supabaseConfigured ? "success" : "cyan"}>
              {supabaseConfigured ? "Supabase Cloud" : "Local SQLite Auth"}
            </Badge>
          </div>

          {user ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="type-card">{user.displayName}</div>
                    <div className="type-meta mt-0.5">{user.email}</div>
                  </div>
                  <Badge tone="accent">Role: {user.role}</Badge>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 type-meta">
                  <Badge tone="success">
                    <ShieldCheck className="h-3 w-3" /> HttpOnly Signed Cookie Active
                  </Badge>
                  <Badge>Timezone: {user.timezone}</Badge>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button variant="destructive" size="sm" leftIcon={<LogOut className="h-3.5 w-3.5" />} onClick={handleLogout}>
                  Sign Out &amp; Revoke Session
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Trash2 className="h-3.5 w-3.5 text-rose-400" />}
                  onClick={() => setConfirmDeleteOpen((v) => !v)}
                >
                  Delete Account &amp; Data
                </Button>
              </div>

              {confirmDeleteOpen && (
                <form onSubmit={handleDeleteAccount} className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 space-y-3">
                  <p className="text-xs text-rose-200">
                    Permanently deletes your user account, active sessions, and AI conversations/memory. Enter your
                    password to confirm:
                  </p>
                  <Input
                    type="password"
                    required
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="Confirm current password"
                  />
                  {error && (
                    <p className="text-xs text-rose-300" role="alert">
                      {error}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <Button type="submit" variant="destructive" size="sm" loading={busy}>
                      Confirm Permanent Deletion
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmDeleteOpen(false)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <Tabs
                value={mode}
                onChange={(m) => {
                  setMode(m);
                  setError(null);
                  setPreviewToken(null);
                }}
                items={[
                  { id: "login", label: "Sign In" },
                  { id: "register", label: "Create Account" },
                  { id: "magic", label: "Magic Link" },
                  { id: "reset", label: "Reset Password" },
                ]}
              />

              <form onSubmit={submitAuth} className="space-y-3.5">
                {mode === "register" && (
                  <FieldWrapper label="Display Name">
                    <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Ansh" />
                  </FieldWrapper>
                )}

                <FieldWrapper label="Email Address">
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </FieldWrapper>

                {(mode === "login" || mode === "register" || (mode === "reset" && tokenInput)) && (
                  <FieldWrapper label={mode === "reset" ? "New Password (min 8 chars)" : "Password"}>
                    <Input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                    />
                  </FieldWrapper>
                )}

                {(mode === "magic" || mode === "reset") && (
                  <FieldWrapper
                    label="Single-Use Token (leave empty to request)"
                    helper={previewToken ? `Local preview token generated: ${previewToken}` : undefined}
                  >
                    <Input
                      value={tokenInput}
                      onChange={(e) => setTokenInput(e.target.value)}
                      placeholder="Paste token to verify..."
                      className="font-mono-tech text-xs"
                    />
                  </FieldWrapper>
                )}

                {error && (
                  <p className="text-xs text-rose-400" role="alert">
                    {error}
                  </p>
                )}

                <Button
                  type="submit"
                  loading={busy}
                  leftIcon={mode === "magic" ? <Mail className="h-3.5 w-3.5" /> : <KeyRound className="h-3.5 w-3.5" />}
                >
                  {mode === "login"
                    ? "Sign In"
                    : mode === "register"
                      ? "Create Account"
                      : tokenInput
                        ? "Verify Token"
                        : "Generate Single-Use Token"}
                </Button>

                <p className="text-[11px] text-[var(--text-muted)]">
                  By continuing, you agree to AKI&apos;s{" "}
                  <Link href="/privacy" className="text-[var(--accent-primary)] hover:underline">
                    Privacy Policy
                  </Link>{" "}
                  and{" "}
                  <Link href="/terms" className="text-[var(--accent-primary)] hover:underline">
                    Terms of Service
                  </Link>
                  .
                </p>
              </form>
            </div>
          )}
        </Card>

        {/* Notifications Panel */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[var(--accent-cyan)]" />
              <h2 className="type-section">Notifications</h2>
            </div>
            <Badge tone="cyan">{notifications.filter((n) => !n.readAt).length} unread</Badge>
          </div>

          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {notifications.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-secondary)]">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">{n.title}</span>
                      <Badge tone={n.category === "security" ? "accent" : "neutral"}>{n.category}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">{n.message}</p>
                  </div>
                  {!n.readAt && (
                    <button
                      type="button"
                      onClick={() => void markRead(n.id)}
                      title="Mark as read"
                      className="text-[var(--accent-cyan)] hover:opacity-80 cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
