import fs from "node:fs";
import path from "node:path";
import { ResourceDomain } from "./types";

const SAFE_WEB_PROTOCOLS = new Set(["https:", "http:"]);
const SAFE_LAUNCH_PROTOCOLS = new Set(["https:", "http:", "vscode:", "steam:", "discord:", "obsidian:", "notion:"]);

export const ALLOWED_RESOURCE_DOMAINS = new Set<ResourceDomain>([
  "web_app",
  "website",
  "software_project",
  "browser_game",
  "pc_game",
  "online_course",
  "learning_resource",
  "social_account",
  "dev_tool",
  "productivity_tool",
  "bookmark",
  "digital_resource",
]);

export const ALLOWED_RESOURCE_STATUSES = new Set([
  "active",
  "in_progress",
  "paused",
  "completed",
  "archived",
]);

export const ALLOWED_TASK_STATUSES = new Set(["inbox", "in_progress", "blocked", "done"]);
export const ALLOWED_TASK_PRIORITIES = new Set(["P1", "P2", "P3"]);

export function sanitizeText(input: unknown, maxLen = 500): string {
  if (typeof input !== "string") return "";
  // Strip ASCII control characters (except newlines/tabs) and normalize whitespace length
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

export function validateSafeUrl(raw: unknown, allowRelative = false): string {
  const value = sanitizeText(raw, 2000);
  if (!value) return "";
  if (allowRelative && value.startsWith("/") && !value.startsWith("//")) {
    return value;
  }
  try {
    const parsed = new URL(value);
    if (!SAFE_WEB_PROTOCOLS.has(parsed.protocol)) {
      throw new Error(`Disallowed URL protocol: ${parsed.protocol}`);
    }
    return parsed.toString();
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("Disallowed")) throw err;
    throw new Error("Invalid URL format. Must start with https:// or http://");
  }
}

export function validateLaunchUri(raw: unknown): string {
  const value = sanitizeText(raw, 2000);
  if (!value) return "";
  try {
    const parsed = new URL(value);
    if (!SAFE_LAUNCH_PROTOCOLS.has(parsed.protocol)) {
      throw new Error(`Disallowed launch URI protocol: ${parsed.protocol}`);
    }
    return value;
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("Disallowed")) throw err;
    throw new Error("Invalid launch URI format.");
  }
}

export function validateLocalPath(raw: unknown): string {
  const value = sanitizeText(raw, 1000);
  if (!value) return "";
  if (value.includes("..") || value.includes("\0")) {
    throw new Error("Path traversal segments ('..') are not permitted.");
  }
  return value;
}

export function isExistingSafeDirectory(rawPath: string): { ok: boolean; resolved?: string; reason?: string } {
  if (!rawPath || rawPath.includes("..") || rawPath.includes("\0")) {
    return { ok: false, reason: "Invalid or unsafe path." };
  }
  const resolved = path.resolve(rawPath);
  if (!fs.existsSync(resolved)) {
    return { ok: false, reason: "Target directory does not exist." };
  }
  const stat = fs.lstatSync(resolved);
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    return { ok: false, reason: "Target must be a real directory (not a symlink or executable file)." };
  }
  return { ok: true, resolved };
}

export function validateSafeRedirectPath(raw: unknown, fallback = "/workspace"): string {
  const value = sanitizeText(raw, 500);
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || /[\r\n\\]/.test(value)) {
    return fallback;
  }
  return value;
}

export function pickAllowedResourcePatch(body: Record<string, unknown>): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  if (typeof body.domain === "string" && ALLOWED_RESOURCE_DOMAINS.has(body.domain as ResourceDomain)) {
    patch.domain = body.domain;
  }
  if (typeof body.title === "string") {
    const title = sanitizeText(body.title, 160);
    if (!title) throw new Error("Title cannot be empty.");
    patch.title = title;
  }
  if (typeof body.subtitle === "string") patch.subtitle = sanitizeText(body.subtitle, 280);
  if (typeof body.url === "string") patch.url = validateSafeUrl(body.url, true);
  if (typeof body.localPath === "string") patch.localPath = validateLocalPath(body.localPath);
  if (typeof body.launchUri === "string") patch.launchUri = validateLaunchUri(body.launchUri);
  if (typeof body.status === "string" && ALLOWED_RESOURCE_STATUSES.has(body.status)) {
    patch.status = body.status;
  }
  if (typeof body.isPinned === "boolean") patch.isPinned = body.isPinned;
  if (typeof body.isFavorite === "boolean") patch.isFavorite = body.isFavorite;
  if (Array.isArray(body.tags)) {
    patch.tags = body.tags.slice(0, 15).map((t) => sanitizeText(t, 40)).filter(Boolean);
  }
  if (typeof body.notes === "string") patch.notes = sanitizeText(body.notes, 4000);
  if (typeof body.accentColor === "string" && /^#[0-9A-Fa-f]{6}$/.test(body.accentColor)) {
    patch.accentColor = body.accentColor;
  }
  if (typeof body.metadata === "object" && body.metadata !== null && !Array.isArray(body.metadata)) {
    patch.metadata = body.metadata;
  }
  return patch;
}

const PRIVATE_OR_METADATA_HOSTS = [
  /^169\.254\./,
  /^10\./,
  /^127\./,
  /^0\.0\.0\.0$/,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^localhost$/i,
  /^\[?::1\]?$/i,
  /^\[?fe80:/i,
];

/**
 * Validates external URLs used for server-side fetches against SSRF
 * by blocking private networks, loopback hosts, and cloud metadata IPs.
 */
export function validateExternalFetchUrl(raw: unknown): string {
  const normalized = validateSafeUrl(raw, false);
  if (!normalized) return "";
  const parsed = new URL(normalized);
  if (PRIVATE_OR_METADATA_HOSTS.some((rx) => rx.test(parsed.hostname))) {
    throw new Error("Restricted internal or cloud-metadata destination is not allowed.");
  }
  return normalized;
}

export function pickAllowedTaskPatch(body: Record<string, unknown>): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  if (typeof body.title === "string") {
    const title = sanitizeText(body.title, 180);
    if (!title) throw new Error("Task title cannot be empty.");
    patch.title = title;
  }
  if (typeof body.description === "string") patch.description = sanitizeText(body.description, 1200);
  if (typeof body.status === "string" && ALLOWED_TASK_STATUSES.has(body.status)) {
    patch.status = body.status;
  }
  if (typeof body.priority === "string" && ALLOWED_TASK_PRIORITIES.has(body.priority)) {
    patch.priority = body.priority;
  }
  if (body.dueDate === null || (typeof body.dueDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate))) {
    patch.dueDate = body.dueDate;
  }
  if (Array.isArray(body.tags)) {
    patch.tags = body.tags.slice(0, 12).map((t) => sanitizeText(t, 40)).filter(Boolean);
  }
  return patch;
}

export function pickAllowedGoalPatch(body: Record<string, unknown>): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  if (typeof body.title === "string") {
    const title = sanitizeText(body.title, 160);
    if (!title) throw new Error("Goal title cannot be empty.");
    patch.title = title;
  }
  if (typeof body.category === "string") patch.category = sanitizeText(body.category, 60) || "Personal";
  if (typeof body.targetValue === "number" && Number.isFinite(body.targetValue)) {
    patch.targetValue = Math.max(1, Math.min(1_000_000, body.targetValue));
  }
  if (typeof body.currentValue === "number" && Number.isFinite(body.currentValue)) {
    patch.currentValue = Math.max(0, Math.min(1_000_000, body.currentValue));
  }
  if (typeof body.unit === "string") patch.unit = sanitizeText(body.unit, 20) || "%";
  if (body.deadline === null || (typeof body.deadline === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.deadline))) {
    patch.deadline = body.deadline;
  }
  return patch;
}

const ALLOWED_ACCENTS = new Set(["electric", "violet", "cyan"]);
const ALLOWED_DENSITIES = new Set(["comfortable", "compact"]);

export function pickAllowedSettingsPatch(body: Record<string, unknown>): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  if (typeof body.displayName === "string") patch.displayName = sanitizeText(body.displayName, 80);
  if (typeof body.workspaceTitle === "string") patch.workspaceTitle = sanitizeText(body.workspaceTitle, 80);
  if (typeof body.tagline === "string") patch.tagline = sanitizeText(body.tagline, 180);
  if (typeof body.accentPreset === "string" && ALLOWED_ACCENTS.has(body.accentPreset)) {
    patch.accentPreset = body.accentPreset;
  }
  if (typeof body.density === "string" && ALLOWED_DENSITIES.has(body.density)) {
    patch.density = body.density;
  }
  if (typeof body.backdrop3d === "boolean") patch.backdrop3d = body.backdrop3d;
  if (typeof body.bootAnimation === "boolean") patch.bootAnimation = body.bootAnimation;
  if (typeof body.localLauncherEnabled === "boolean") patch.localLauncherEnabled = body.localLauncherEnabled;
  return patch;
}

// In-memory Idempotency-Key cache (TTL 10 minutes)
const idempotencyStore = new Map<string, { status: number; body: unknown; expiresAt: number }>();

export function getIdempotentResponse(key: string | null): { status: number; body: unknown } | null {
  if (!key) return null;
  const hit = idempotencyStore.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    idempotencyStore.delete(key);
    return null;
  }
  return { status: hit.status, body: hit.body };
}

export function setIdempotentResponse(key: string | null, status: number, body: unknown): void {
  if (!key) return;
  if (idempotencyStore.size > 500) {
    const firstKey = idempotencyStore.keys().next().value;
    if (firstKey) idempotencyStore.delete(firstKey);
  }
  idempotencyStore.set(key, { status, body, expiresAt: Date.now() + 10 * 60 * 1000 });
}
