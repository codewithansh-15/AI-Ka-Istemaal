"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { AkiLogo } from "./AkiLogo";
import type { SiteAuthProvider, SiteUserProfile } from "@/lib/db";
import { MOTION_EASE } from "@/lib/motion";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (user: SiteUserProfile) => void;
}

const PROVIDERS: Array<{ id: SiteAuthProvider; label: string; hint: string }> = [
  { id: "google", label: "Google", hint: "Enter your Google email" },
  { id: "apple", label: "Apple", hint: "Enter your Apple ID email" },
  { id: "mobile", label: "Mobile", hint: "Enter your mobile number" },
];

function ProviderGlyph({ id }: { id: SiteAuthProvider }) {
  if (id === "google") {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
        <path
          fill="#EA4335"
          d="M12 10.2v3.9h5.4c-.2 1.2-1.4 3.6-5.4 3.6-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12S6.6 21.8 12 21.8c6.9 0 9.6-4.8 9.6-7.3 0-.5 0-.9-.1-1.3H12z"
        />
      </svg>
    );
  }
  if (id === "apple") {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M16.36 12.7c0-2.1 1.72-3.12 1.8-3.17-1-1.44-2.52-1.64-3.06-1.66-1.3-.14-2.55.77-3.21.77-.67 0-1.69-.75-2.79-.73-1.43.02-2.76.84-3.5 2.12-1.5 2.6-.38 6.45 1.07 8.56.71 1.03 1.56 2.18 2.68 2.14 1.08-.04 1.49-.7 2.8-.7 1.3 0 1.67.7 2.81.68 1.16-.02 1.9-1.05 2.6-2.08.82-1.2 1.16-2.36 1.18-2.42-.03-.01-2.38-.92-2.38-3.51zM14.2 6.44c.59-.72.99-1.72.88-2.72-.85.03-1.88.57-2.49 1.28-.54.63-1.02 1.65-.89 2.62.95.07 1.91-.48 2.5-1.18z" />
      </svg>
    );
  }
  return <Smartphone className="h-4 w-4 text-[#C084FC]" />;
}

export function AuthModal({ open, onClose, onAuthenticated }: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [provider, setProvider] = useState<SiteAuthProvider>("google");

  const [displayName, setDisplayName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const switchMode = (nextMode: "login" | "signup") => {
    setMode(nextMode);
    setError(null);
  };

  const trySaveToBrowserPasswordManager = async (id: string, pass: string, name?: string) => {
    try {
      const win = window as unknown as {
        PasswordCredential?: new (data: { id: string; password: string; name?: string }) => Credential;
      };
      if (win.PasswordCredential && navigator.credentials?.store) {
        const cred = new win.PasswordCredential({
          id,
          password: pass,
          name: name || id,
        });
        await navigator.credentials.store(cred);
      }
    } catch {
      // Browser handles native save via autocomplete="new-password" / "current-password"
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === "signup") {
      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setBusy(true);
    try {
      const res = await fetch("/api/user-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: mode,
          provider,
          identifier,
          displayName,
          password,
        }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        user?: SiteUserProfile;
        error?: string;
      };
      if (!res.ok || !data.authenticated || !data.user) {
        setError(data.error ?? "Authentication failed.");
        return;
      }

      await trySaveToBrowserPasswordManager(identifier.trim(), password, data.user.displayName);

      onAuthenticated(data.user);
      setPassword("");
      setConfirmPassword("");
      onClose();
    } catch {
      setError("Network error while connecting to server.");
    } finally {
      setBusy(false);
    }
  };

  const activeProviderMeta = PROVIDERS.find((p) => p.id === provider) ?? PROVIDERS[0];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="aki-glass-panel relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-[28px] border border-[#A855F7]/35 p-6 shadow-[0_30px_90px_-20px_rgba(124,58,237,0.55)] sm:p-7"
          >
            {/* Top Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AkiLogo variant="compact" size={34} showTagline={false} />
                <div>
                  <div className="font-heading text-base font-black text-[var(--text-primary)]">
                    AI Ka Istemaal Account
                  </div>
                  <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#E6D3B8]">
                    Stays Logged In Until Manual Logout
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close login modal"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Distinct Dual-Section Switcher: Log In vs Sign Up */}
            <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/90 p-1.5">
              {(["login", "signup"] as const).map((tab) => {
                const active = mode === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => switchMode(tab)}
                    className={`relative rounded-xl py-2.5 font-heading text-xs font-extrabold transition-colors cursor-pointer ${
                      active ? "text-[#FAF5EE]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="authModalModePill"
                        transition={{ type: "spring", stiffness: 420, damping: 30 }}
                        className={`absolute inset-0 rounded-xl ${
                          tab === "login"
                            ? "bg-gradient-to-r from-[#7C3AED] to-[#A855F7]"
                            : "bg-gradient-to-r from-[#9333EA] via-[#A855F7] to-[#B08D63]"
                        }`}
                      />
                    )}
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      {tab === "login" ? <Lock className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
                      {tab === "login" ? "Log In" : "Sign Up"}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Distinct Section Form */}
            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, x: mode === "login" ? -14 : 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: mode === "login" ? 14 : -14 }}
                transition={{ duration: 0.24, ease: MOTION_EASE }}
                className="mt-5"
              >
                <div
                  className={`rounded-2xl border p-3.5 ${
                    mode === "login"
                      ? "border-[#A855F7]/30 bg-[#7C3AED]/10"
                      : "border-[#E6D3B8]/30 bg-[#E6D3B8]/10"
                  }`}
                >
                  <div className="font-heading text-sm font-black text-[var(--text-primary)]">
                    {mode === "login" ? "Welcome Back to AKI" : "Create Your New AKI Account"}
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {mode === "login"
                      ? "Select Google, Apple, or Mobile Number and enter your password to log in."
                      : "Pick your method, set a password (saveable to Google Password Manager), and sign in instantly."}
                  </p>
                </div>

                {/* Method Selector: Google / Apple / Mobile Number */}
                <div className="mt-4">
                  <div className="mb-2 font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                    Select Account Method
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {PROVIDERS.map((p) => {
                      const selected = provider === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setProvider(p.id);
                            setError(null);
                          }}
                          className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 font-heading text-xs font-bold transition-all cursor-pointer ${
                            selected
                              ? "border-[#A855F7] bg-[#7C3AED]/20 text-[#FAF5EE] shadow-md shadow-[#7C3AED]/25"
                              : "border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[#A855F7]/45 hover:text-[var(--text-primary)]"
                          }`}
                        >
                          <ProviderGlyph id={p.id} />
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <form onSubmit={handleSubmit} autoComplete="on" className="mt-4 space-y-3.5">
                  {mode === "signup" && (
                    <div>
                      <label
                        htmlFor="auth-name"
                        className="block font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-secondary)]"
                      >
                        Full Name *
                      </label>
                      <div className="relative mt-1">
                        <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                        <input
                          id="auth-name"
                          name="name"
                          type="text"
                          required
                          autoComplete="name"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder="Your name"
                          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-2.5 pl-9 pr-3.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-identifier"
                      className="block font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      {provider === "mobile"
                        ? "Mobile Number *"
                        : provider === "google"
                          ? "Google Email *"
                          : "Apple ID Email *"}
                    </label>
                    <div className="relative mt-1">
                      {provider === "mobile" ? (
                        <Smartphone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                      ) : (
                        <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                      )}
                      <input
                        id="auth-identifier"
                        name="username"
                        type={provider === "mobile" ? "tel" : "email"}
                        required
                        autoComplete="username"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder={activeProviderMeta.hint}
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-2.5 pl-9 pr-3.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      {mode === "signup" ? "Set Password (Google Password Manager Ready) *" : "Password *"}
                    </label>
                    <div className="relative mt-1">
                      <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input
                        id="auth-password"
                        name={mode === "signup" ? "new-password" : "password"}
                        type="password"
                        required
                        minLength={6}
                        autoComplete={mode === "signup" ? "new-password" : "current-password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={mode === "signup" ? "Create a password (min 6 chars)" : "Enter your password"}
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-2.5 pl-9 pr-3.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>
                  </div>

                  {mode === "signup" && (
                    <div>
                      <label
                        htmlFor="auth-confirm-password"
                        className="block font-mono-tech text-[10px] uppercase tracking-wider text-[var(--text-secondary)]"
                      >
                        Confirm Password *
                      </label>
                      <div className="relative mt-1">
                        <ShieldCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                        <input
                          id="auth-confirm-password"
                          name="confirm-password"
                          type="password"
                          required
                          minLength={6}
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter your password"
                          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-2.5 pl-9 pr-3.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                        />
                      </div>
                    </div>
                  )}

                  {error && (
                    <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="aki-liquid-btn inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#E6D3B8]/35 bg-gradient-to-r from-[#7C3AED] via-[#9333EA] to-[#A855F7] py-3 font-heading text-sm font-black text-[#FAF5EE] shadow-lg shadow-[#7C3AED]/35 transition-transform hover:scale-[1.01] disabled:opacity-60 cursor-pointer"
                  >
                    {busy
                      ? mode === "signup"
                        ? "Creating Account..."
                        : "Logging In..."
                      : mode === "signup"
                        ? `Sign Up with ${activeProviderMeta.label}`
                        : `Log In with ${activeProviderMeta.label}`}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
