"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AppWindow,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  FolderGit2,
  Gamepad2,
  Globe,
  GraduationCap,
  ImagePlus,
  Lock,
  LogOut,
  ShieldCheck,
  Trash2,
  User,
} from "lucide-react";
import { AkiLogo } from "./AkiLogo";
import type { BlogPostItem } from "@/lib/db";
import type { ResourceDomain, ResourceItem } from "@/lib/types";

type AdminCategoryId =
  | "software_project"
  | "browser_game"
  | "web_app"
  | "website"
  | "digital_resource"
  | "online_course"
  | "blogs";

interface CategoryMeta {
  id: AdminCategoryId;
  label: string;
  singular: string;
  targetHref: string;
  targetLabel: string;
  requiresUrl: boolean;
  icon: React.ComponentType<{ className?: string }>;
}

const ADMIN_CATEGORIES: CategoryMeta[] = [
  {
    id: "software_project",
    label: "Projects",
    singular: "Project",
    targetHref: "/#latest-projects",
    targetLabel: "Latest Projects",
    requiresUrl: true,
    icon: FolderGit2,
  },
  {
    id: "browser_game",
    label: "Games",
    singular: "Game",
    targetHref: "/workspace/games",
    targetLabel: "Games Library",
    requiresUrl: true,
    icon: Gamepad2,
  },
  {
    id: "web_app",
    label: "Web Apps",
    singular: "Web App",
    targetHref: "/workspace/apps",
    targetLabel: "Web Apps Hub",
    requiresUrl: true,
    icon: AppWindow,
  },
  {
    id: "website",
    label: "Websites",
    singular: "Website",
    targetHref: "/workspace/websites",
    targetLabel: "Websites Hub",
    requiresUrl: true,
    icon: Globe,
  },
  {
    id: "digital_resource",
    label: "Skills",
    singular: "Skill",
    targetHref: "/workspace/goals",
    targetLabel: "Skills & Goals",
    requiresUrl: false,
    icon: BrainCircuit,
  },
  {
    id: "online_course",
    label: "Courses",
    singular: "Course",
    targetHref: "/workspace/courses",
    targetLabel: "Courses Hub",
    requiresUrl: true,
    icon: GraduationCap,
  },
  {
    id: "blogs",
    label: "Blogs",
    singular: "Blog",
    targetHref: "/blogs",
    targetLabel: "Daily Blogs",
    requiresUrl: false,
    icon: BookOpen,
  },
];

function broadcastLiveSync(category: AdminCategoryId) {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return;
  try {
    const ch = new BroadcastChannel("aki_live_sync");
    ch.postMessage({ type: "published", category, at: Date.now() });
    ch.close();
  } catch {
    // ignore if browser restricts BroadcastChannel
  }
}

async function parseJsonSafe<T>(res: Response): Promise<T & { error?: string }> {
  const text = await res.text();
  try {
    return JSON.parse(text) as T & { error?: string };
  } catch {
    return {
      error: text.trim().slice(0, 180) || `Server responded with HTTP ${res.status}`,
    } as T & { error?: string };
  }
}

/**
 * Automatically resizes & compresses large cover photos (e.g. 5-15MB phone/camera shots)
 * into crisp <= 1400px WebP/JPEG (~80-250KB) so uploads succeed in milliseconds on Vercel & localhost.
 */
async function compressImageForUpload(file: File): Promise<File> {
  if (file.type === "image/gif" || file.size <= 350 * 1024) {
    return file;
  }
  if (typeof window === "undefined" || typeof document === "undefined") {
    return file;
  }
  try {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ""));
      reader.onerror = () => reject(new Error("Read failed"));
      reader.readAsDataURL(file);
    });
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image decode failed"));
      el.src = dataUrl;
    });

    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.84)
    );
    if (!blob || blob.size >= file.size) return file;
    const safeName = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], safeName, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export function AdminDashboardView() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  // Login form state (always required fresh on every visit)
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [lockSeconds, setLockSeconds] = useState(0);

  // Active category & data
  const [category, setCategory] = useState<AdminCategoryId>("software_project");
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [blogs, setBlogs] = useState<BlogPostItem[]>([]);
  const [totalBlogViews, setTotalBlogViews] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Unified publish form fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [publishedBy, setPublishedBy] = useState("Ansh");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [skillFile, setSkillFile] = useState<File | null>(null);
  const [tags, setTags] = useState("");
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const skillFileInputRef = useRef<HTMLInputElement | null>(null);

  const activeCategoryMeta = useMemo(
    () => ADMIN_CATEGORIES.find((c) => c.id === category) ?? ADMIN_CATEGORIES[0],
    [category]
  );

  const loadAdminData = useCallback(async () => {
    const [resItems, resBlogs] = await Promise.all([
      fetch("/api/admin/projects?category=all", { cache: "no-store" }),
      fetch("/api/admin/blogs", { cache: "no-store" }),
    ]);
    if (resItems.ok) {
      const data = (await resItems.json()) as { items?: ResourceItem[] };
      setResources(data.items ?? []);
    }
    if (resBlogs.ok) {
      const data = (await resBlogs.json()) as { items?: BlogPostItem[]; totalViews?: number };
      setBlogs(data.items ?? []);
      setTotalBlogViews(data.totalViews ?? 0);
    }
  }, []);

  // Force fresh Gmail + password verification every time /admin is opened, while preserving any active lockout timer
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/auth?fresh=1", { cache: "no-store" });
        if (res.ok && active) {
          const data = (await res.json()) as { locked?: boolean; retryAfterSec?: number };
          setAuthenticated(false);
          setAdminEmail(null);
          if (data.locked && typeof data.retryAfterSec === "number" && data.retryAfterSec > 0) {
            setLockSeconds(data.retryAfterSec);
          }
        }
      } finally {
        if (active) setCheckingAuth(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Live 1-second cooldown countdown timer
  useEffect(() => {
    if (lockSeconds <= 0) return;
    const id = window.setInterval(() => {
      setLockSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [lockSeconds]);

  const formatCooldown = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) {
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockSeconds > 0) return;
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        email?: string;
        error?: string;
        locked?: boolean;
        retryAfterSec?: number;
      };
      if (!res.ok || !data.authenticated) {
        if (data.locked && typeof data.retryAfterSec === "number" && data.retryAfterSec > 0) {
          setLockSeconds(data.retryAfterSec);
        }
        setAuthError(data.error ?? "Invalid admin credentials.");
        return;
      }
      setLockSeconds(0);
      setAuthenticated(true);
      setAdminEmail(data.email ?? email);
      setPassword("");
      await loadAdminData();
    } catch {
      setAuthError("Unable to reach authentication server.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    setAuthenticated(false);
    setAdminEmail(null);
    setResources([]);
    setBlogs([]);
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setUrl("");
    setImageUrl("");
    setImageFile(null);
    setSkillFile(null);
    setTags("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (skillFileInputRef.current) skillFileInputRef.current.value = "";
  };

  const handleFinishPublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setErrorMsg(null);
    setSaving(true);
    const t0 = performance.now();
    try {
      const preparedImage = imageFile ? await compressImageForUpload(imageFile) : null;

      if (category === "blogs") {
        const form = new FormData();
        form.append("title", title);
        form.append("description", description);
        form.append("postedBy", publishedBy || "Ansh");
        if (preparedImage) {
          form.append("image", preparedImage);
        } else if (imageUrl.trim()) {
          form.append("imageUrl", imageUrl.trim());
        }
        const res = await fetch("/api/admin/blogs", { method: "POST", body: form, credentials: "same-origin" });
        const data = await parseJsonSafe<{ item?: BlogPostItem }>(res);
        if (!res.ok || !data.item) {
          setErrorMsg(data.error ?? `Could not publish blog (HTTP ${res.status}).`);
          return;
        }
        setBlogs((prev) => [data.item!, ...prev]);
        resetForm();
        broadcastLiveSync("blogs");
        const ms = Math.max(1, Math.round(performance.now() - t0));
        setNotice(`Blog published live in ${ms}ms! Now visible on the homepage & /blogs.`);
      } else {
        const form = new FormData();
        form.append("category", category);
        form.append("title", title);
        form.append("description", description);
        if (category === "digital_resource") {
          if (skillFile) {
            form.append("skillFile", skillFile);
          }
        } else {
          form.append("url", url);
        }
        form.append("publishedBy", publishedBy || "Ansh");
        form.append("stack", tags);
        if (preparedImage) {
          form.append("image", preparedImage);
        } else if (imageUrl.trim()) {
          form.append("imageUrl", imageUrl.trim());
        }

        const res = await fetch("/api/admin/projects", { method: "POST", body: form, credentials: "same-origin" });
        const data = await parseJsonSafe<{ item?: ResourceItem }>(res);
        if (!res.ok || !data.item) {
          setErrorMsg(data.error ?? `Could not publish ${activeCategoryMeta.singular.toLowerCase()} (HTTP ${res.status}).`);
          return;
        }
        setResources((prev) => [data.item!, ...prev]);
        resetForm();
        broadcastLiveSync(category);
        const ms = Math.max(1, Math.round(performance.now() - t0));
        setNotice(
          `${activeCategoryMeta.singular} published live in ${ms}ms! Now visible on ${activeCategoryMeta.targetLabel}.`
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message
          ? `Upload failed: ${err.message}`
          : "Unable to reach the server. Please check your connection and try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteResource = async (id: string) => {
    setNotice(null);
    setErrorMsg(null);
    const res = await fetch(`/api/admin/projects?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setResources((prev) => prev.filter((item) => item.id !== id));
      broadcastLiveSync(category);
      setNotice("Item removed from the live website.");
    }
  };

  const handleDeleteBlog = async (id: string) => {
    setNotice(null);
    setErrorMsg(null);
    const res = await fetch(`/api/admin/blogs?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setBlogs((prev) => {
        const next = prev.filter((b) => b.id !== id);
        setTotalBlogViews(next.reduce((acc, b) => acc + b.views, 0));
        return next;
      });
      broadcastLiveSync("blogs");
      setNotice("Blog deleted.");
    }
  };

  const categoryItems = useMemo(() => {
    if (category === "blogs") return [];
    return resources.filter((r) => r.domain === (category as ResourceDomain));
  }, [resources, category]);

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-primary)] text-sm text-[var(--text-secondary)]">
        Preparing secure admin verification...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--bg-primary)] px-4 py-12 text-[var(--text-primary)]">
        <div
          aria-hidden="true"
          className="aki-liquid-orb pointer-events-none absolute -left-24 top-10 h-96 w-96 blur-3xl opacity-35"
          style={{ background: "radial-gradient(circle, rgba(168,85,247,0.45), transparent 72%)" }}
        />
        <div className="aki-glass-panel relative z-10 w-full max-w-md rounded-[28px] p-7 sm:p-9">
          <div className="flex flex-col items-center text-center">
            <AkiLogo variant="compact" size={48} showTagline={false} />
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#A855F7]/35 bg-[#7C3AED]/18 px-3 py-1 font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#E6D3B8]">
              <Lock className="h-3 w-3 text-[#C084FC]" /> Mandatory Admin Verification
            </span>
            <h1 className="mt-3 font-heading text-2xl font-black tracking-[-0.03em]">
              Verify Gmail &amp; Password
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              For security, admin Gmail and password must be verified every time you enter the panel.
            </p>
          </div>

          <form onSubmit={handleLogin} autoComplete="on" className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-email" className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                Email ID
              </label>
              <input
                id="admin-email"
                name="email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={lockSeconds > 0}
                placeholder="Enter Email id"
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                Password
              </label>
              <input
                id="admin-password"
                name="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={lockSeconds > 0}
                placeholder="Enter admin password"
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>

            {lockSeconds > 0 && (
              <div className="flex items-center gap-2.5 rounded-xl border border-amber-400/35 bg-amber-500/12 px-3.5 py-3 text-xs text-amber-200">
                <Clock className="h-4 w-4 shrink-0 text-amber-300 animate-pulse" />
                <div>
                  <div className="font-semibold">
                    Too many wrong password attempts. Login locked.
                  </div>
                  <div className="mt-0.5 font-mono-tech text-[11px] text-amber-300">
                    Try again in <span className="font-bold">{formatCooldown(lockSeconds)}</span>
                  </div>
                </div>
              </div>
            )}

            {authError && lockSeconds === 0 && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy || lockSeconds > 0}
              className="aki-liquid-btn w-full rounded-full border border-[#E6D3B8]/35 bg-gradient-to-r from-[#7C3AED] via-[#9333EA] to-[#A855F7] py-2.5 font-heading text-sm font-bold text-[#FAF5EE] shadow-lg shadow-[#7C3AED]/30 transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {lockSeconds > 0
                ? `Locked (${formatCooldown(lockSeconds)})`
                : authBusy
                  ? "Verifying..."
                  : "Verify & Unlock Admin Panel"}
            </button>
          </form>

          <div className="mt-5 text-center">
            <Link href="/" className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]">
              <ArrowLeft className="h-3 w-3" /> Return to AI Ka Istemaal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <Link href="/">
              <AkiLogo variant="compact" size={34} showTagline={false} />
            </Link>
            <div>
              <div className="flex items-center gap-1.5 font-heading text-sm font-black">
                AKI Admin Studio
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono-tech text-[10px] text-emerald-300">
                  <ShieldCheck className="h-3 w-3" /> Verified
                </span>
              </div>
              <div className="font-mono-tech text-[10px] text-[var(--text-muted)]">{adminEmail}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              View Website
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Lock &amp; Exit
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
        {/* Category Selector Bar */}
        <div className="aki-glass-panel rounded-[22px] p-3.5">
          <div className="mb-2.5 px-1 font-mono-tech text-[10px] font-bold uppercase tracking-[0.2em] text-[#E6D3B8]">
            Select What You Want to Post
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {ADMIN_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = category === cat.id;
              const count =
                cat.id === "blogs"
                  ? blogs.length
                  : resources.filter((r) => r.domain === cat.id).length;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategory(cat.id);
                    setNotice(null);
                    setErrorMsg(null);
                  }}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 font-heading text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? "bg-gradient-to-r from-[#7C3AED] to-[#A855F7] text-[#FAF5EE] shadow-md shadow-[#7C3AED]/35"
                      : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#A855F7]/45 hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {cat.label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono-tech text-[10px] ${
                      active ? "bg-white/20 text-[#FAF5EE]" : "bg-white/[0.06] text-[var(--text-muted)]"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Instant Feedback Banner */}
        {notice && (
          <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/12 px-4 py-3 text-xs text-emerald-200">
            <span className="inline-flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" /> {notice}
            </span>
            <Link
              href={activeCategoryMeta.targetHref}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-400/20 px-3 py-1 font-heading text-[11px] font-bold text-emerald-200 hover:bg-emerald-400/30"
            >
              View Live <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        )}
        {errorMsg && (
          <div className="mt-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        {/* Composer + Live Published Items Grid */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Unified Publish Form */}
          <form
            onSubmit={handleFinishPublish}
            className="aki-glass-panel rounded-[24px] p-6 lg:col-span-5 space-y-4 self-start"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-lg font-black">
                  Publish New {activeCategoryMeta.singular}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Appears live on {activeCategoryMeta.targetLabel} within milliseconds of pressing Finish.
                </p>
              </div>
              <activeCategoryMeta.icon className="h-5 w-5 text-[#C084FC]" />
            </div>

            <div>
              <label className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                {activeCategoryMeta.singular} Title *
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`e.g. My Awesome ${activeCategoryMeta.singular}`}
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                  Description *
                </label>
                {category === "blogs" && (
                  <span
                    className={`font-mono-tech text-[10px] ${
                      description.length >= 4800 ? "text-amber-300" : "text-[var(--text-muted)]"
                    }`}
                  >
                    {description.length.toLocaleString()} / 5,000 chars
                  </span>
                )}
              </div>
              <textarea
                required
                rows={category === "blogs" ? 7 : 4}
                maxLength={category === "blogs" ? 5000 : 1200}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  category === "blogs"
                    ? "Write your full blog post (up to 5,000 characters)..."
                    : `Write a clear description for this ${activeCategoryMeta.singular.toLowerCase()}...`
                }
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            <div>
              <label className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                Published By *
              </label>
              <input
                required
                value={publishedBy}
                onChange={(e) => setPublishedBy(e.target.value)}
                placeholder="Your name (e.g. Ansh)"
                className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            {category === "digital_resource" ? (
              <div>
                <label className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                  Add Skill PDF or skill.md *
                </label>
                <div className="mt-1.5 flex items-center gap-2.5">
                  <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#A855F7]/45 bg-[var(--bg-secondary)] px-4 py-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[#A855F7] hover:bg-[#7C3AED]/12 transition-colors">
                    <FileText className="h-4 w-4 text-[#C084FC]" />
                    <span className="truncate">
                      {skillFile ? skillFile.name : "Choose .pdf or skill.md file (max 15 MB)"}
                    </span>
                    <input
                      ref={skillFileInputRef}
                      type="file"
                      required
                      accept=".pdf,.md,application/pdf,text/markdown"
                      className="hidden"
                      onChange={(e) => setSkillFile(e.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>
              </div>
            ) : category !== "blogs" ? (
              <div>
                <label className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                  Link URL {activeCategoryMeta.requiresUrl ? "*" : "(Optional)"}
                </label>
                <input
                  type="url"
                  required={activeCategoryMeta.requiresUrl}
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            ) : null}

            <div>
              <label className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                Cover Image (Upload or URL)
              </label>
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row sm:items-center">
                <label className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]">
                  <ImagePlus className="h-3.5 w-3.5 text-[#C084FC]" />
                  {imageFile ? imageFile.name.slice(0, 18) : "Upload Image"}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                  />
                </label>
                <input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="or paste https://..."
                  className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-xs outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            </div>

            {category !== "blogs" && (
              <div>
                <label className="block font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                  Tags / Stack (comma separated)
                </label>
                <input
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="Next.js, AI, Featured"
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="aki-liquid-btn inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#E6D3B8]/35 bg-gradient-to-r from-[#7C3AED] via-[#9333EA] to-[#A855F7] py-3 font-heading text-sm font-black text-[#FAF5EE] shadow-lg shadow-[#7C3AED]/35 transition-transform hover:scale-[1.01] disabled:opacity-60 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              {saving ? "Publishing..." : `Finish & Publish ${activeCategoryMeta.singular}`}
            </button>
          </form>

          {/* Live Published List for Selected Category */}
          <div className="aki-glass-panel rounded-[24px] p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-black">
                Live {activeCategoryMeta.label} ({category === "blogs" ? blogs.length : categoryItems.length})
              </h2>
              <div className="flex items-center gap-2">
                {category === "blogs" && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#E6D3B8]/25 bg-[#E6D3B8]/10 px-3 py-1 font-mono-tech text-[11px] text-[#E6D3B8]">
                    <Eye className="h-3.5 w-3.5 text-[#C084FC]" /> {totalBlogViews} Total Views
                  </span>
                )}
                <Link
                  href={activeCategoryMeta.targetHref}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 font-mono-tech text-[10px] font-semibold text-[#C084FC] hover:text-[#E6D3B8]"
                >
                  Open {activeCategoryMeta.targetLabel} <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            </div>

            {category === "blogs" ? (
              blogs.length === 0 ? (
                <p className="mt-6 rounded-2xl border border-dashed border-[var(--border-subtle)] p-8 text-center text-xs text-[var(--text-muted)]">
                  No blogs published yet. Fill out the form and press Finish to publish instantly.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {blogs.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/80 p-4"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        {b.imageUrl && (
                          <img
                            src={b.imageUrl}
                            alt={b.title}
                            referrerPolicy="no-referrer"
                            className="h-14 w-14 shrink-0 rounded-xl border border-white/10 object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="truncate font-heading text-sm font-extrabold">{b.title}</div>
                          <p className="mt-0.5 line-clamp-2 text-xs text-[var(--text-secondary)]">{b.description}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-2 font-mono-tech text-[10px] text-[var(--text-muted)]">
                            <span className="inline-flex items-center gap-1 text-[#E6D3B8]">
                              <User className="h-3 w-3 text-[#C084FC]" /> {b.postedBy}
                            </span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1 text-emerald-400">
                              <Eye className="h-3 w-3" /> {b.views} views
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteBlog(b.id)}
                        aria-label={`Delete ${b.title}`}
                        className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )
            ) : categoryItems.length === 0 ? (
              <p className="mt-6 rounded-2xl border border-dashed border-[var(--border-subtle)] p-8 text-center text-xs text-[var(--text-muted)]">
                No {activeCategoryMeta.label.toLowerCase()} published yet. Fill out the form and press Finish to publish
                instantly.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {categoryItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/80 p-4"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      {item.metadata.imageUrl && (
                        <img
                          src={item.metadata.imageUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="h-14 w-14 shrink-0 rounded-xl border border-white/10 object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="truncate font-heading text-sm font-extrabold">{item.title}</div>
                        <p className="mt-0.5 line-clamp-2 text-xs text-[var(--text-secondary)]">{item.subtitle}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 font-mono-tech text-[10px] text-[var(--text-muted)]">
                          {item.metadata.publishedBy && (
                            <span className="inline-flex items-center gap-1 text-[#E6D3B8]">
                              <User className="h-3 w-3 text-[#C084FC]" /> {item.metadata.publishedBy}
                            </span>
                          )}
                          {item.url && (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#C084FC] hover:underline"
                            >
                              {item.domain === "digital_resource"
                                ? `Open ${item.metadata.assetType || "Skill File"}${item.metadata.fileSizeLabel ? ` (${item.metadata.fileSizeLabel})` : ""}`
                                : item.url}{" "}
                              <ArrowUpRight className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteResource(item.id)}
                      aria-label={`Delete ${item.title}`}
                      className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
