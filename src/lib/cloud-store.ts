import crypto from "node:crypto";
import { list, put } from "@vercel/blob";
import {
  BlogPostItem,
  createBlog as createLocalBlog,
  createResource as createLocalResource,
  deleteBlog as deleteLocalBlog,
  deleteResource as deleteLocalResource,
  incrementBlogViews as incrementLocalBlogViews,
  listBlogs as listLocalBlogs,
  listResources as listLocalResources,
} from "./db";
import type { ResourceDomain, ResourceItem, ResourceMetadata } from "./types";

const BLOGS_BLOB_KEY = "aki/blogs.json";
const ITEMS_BLOB_KEY = "aki/items.json";
const CACHE_TTL_MS = 30_000; // 30s hot memory cache (immediately invalidated on any write)

interface CacheEntry<T> {
  data: T;
  url: string | null;
  expiresAt: number;
}

declare global {
  var __akiBlobCache: Record<string, CacheEntry<unknown>> | undefined;
}

function getCacheStore(): Record<string, CacheEntry<unknown>> {
  if (!globalThis.__akiBlobCache) {
    globalThis.__akiBlobCache = {};
  }
  return globalThis.__akiBlobCache;
}

export function isCloudBlobEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

async function readJsonBlob<T>(key: string, fallback: T): Promise<T> {
  const store = getCacheStore();
  const cached = store[key] as CacheEntry<T> | undefined;
  const now = Date.now();

  // Instant 0ms return when warm in memory
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  try {
    let url = cached?.url ?? null;
    if (!url) {
      const { blobs } = await list({ prefix: key, limit: 5 });
      const match = blobs.find((b) => b.pathname === key) ?? blobs[0];
      url = match?.url ?? null;
    }
    if (!url) {
      store[key] = { data: fallback, url: null, expiresAt: now + CACHE_TTL_MS };
      return fallback;
    }

    const res = await fetch(`${url}?t=${now}`, { cache: "no-store" });
    if (!res.ok) {
      return cached?.data ?? fallback;
    }
    const parsed = (await res.json()) as T;
    store[key] = { data: parsed, url, expiresAt: now + CACHE_TTL_MS };
    return parsed;
  } catch {
    return cached?.data ?? fallback;
  }
}

async function writeJsonBlob<T>(key: string, payload: T): Promise<void> {
  const uploaded = await put(key, JSON.stringify(payload), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 0,
  });
  const store = getCacheStore();
  store[key] = {
    data: payload,
    url: uploaded.url,
    expiresAt: Date.now() + CACHE_TTL_MS,
  };
}

export async function uploadAssetToCloudBlob(params: {
  folder: "blogs" | "items" | "skills";
  ext: string;
  contentType: string;
  buffer: Buffer;
}): Promise<string> {
  const key = `aki/${params.folder}/${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${params.ext}`;
  const uploaded = await put(key, params.buffer, {
    access: "public",
    addRandomSuffix: false,
    contentType: params.contentType,
  });
  return uploaded.url;
}

// --- Persistent Blogs API (Vercel Blob in production, SQLite locally) ---

export async function getBlogsPersistent(): Promise<BlogPostItem[]> {
  if (!isCloudBlobEnabled()) {
    return listLocalBlogs();
  }
  const items = await readJsonBlob<BlogPostItem[]>(BLOGS_BLOB_KEY, []);
  return items.sort((a, b) => (Date.parse(b.createdAt || "") || 0) - (Date.parse(a.createdAt || "") || 0));
}

export async function createBlogPersistent(input: {
  title: string;
  description: string;
  imageUrl?: string;
  postedBy?: string;
}): Promise<BlogPostItem> {
  if (!isCloudBlobEnabled()) {
    return createLocalBlog(input);
  }
  // Bypass cache before write so concurrent edits are never overwritten
  delete getCacheStore()[BLOGS_BLOB_KEY];
  const existing = await getBlogsPersistent();
  const now = new Date().toISOString();
  const item: BlogPostItem = {
    id: `blog-${crypto.randomBytes(5).toString("hex")}`,
    title: input.title.trim().slice(0, 180),
    description: input.description.trim().slice(0, 5000),
    imageUrl: (input.imageUrl ?? "").trim().slice(0, 4_000_000),
    postedBy: (input.postedBy?.trim() || "Ansh").slice(0, 80),
    views: 0,
    createdAt: now,
    updatedAt: now,
  };
  await writeJsonBlob(BLOGS_BLOB_KEY, [item, ...existing]);
  return item;
}

export async function deleteBlogPersistent(id: string): Promise<boolean> {
  if (!isCloudBlobEnabled()) {
    return deleteLocalBlog(id);
  }
  delete getCacheStore()[BLOGS_BLOB_KEY];
  const existing = await getBlogsPersistent();
  const next = existing.filter((b) => b.id !== id);
  if (next.length === existing.length) return false;
  await writeJsonBlob(BLOGS_BLOB_KEY, next);
  return true;
}

export async function incrementBlogViewsPersistent(id: string): Promise<BlogPostItem | null> {
  if (!isCloudBlobEnabled()) {
    return incrementLocalBlogViews(id);
  }
  const existing = await getBlogsPersistent();
  let updatedItem: BlogPostItem | null = null;
  const next = existing.map((b) => {
    if (b.id === id) {
      updatedItem = { ...b, views: b.views + 1 };
      return updatedItem;
    }
    return b;
  });
  if (!updatedItem) return null;
  await writeJsonBlob(BLOGS_BLOB_KEY, next);
  return updatedItem;
}

// --- Persistent Admin Resources (Projects, Games, Web Apps, Websites, Skills, Courses) ---

export async function getResourcesPersistent(domain?: ResourceDomain): Promise<ResourceItem[]> {
  if (!isCloudBlobEnabled()) {
    return domain ? listLocalResources({ domain }) : listLocalResources();
  }
  const items = await readJsonBlob<ResourceItem[]>(ITEMS_BLOB_KEY, []);
  const sorted = items.sort((a, b) => (Date.parse(b.createdAt || "") || 0) - (Date.parse(a.createdAt || "") || 0));
  return domain ? sorted.filter((r) => r.domain === domain) : sorted;
}

export async function createResourcePersistent(input: {
  domain: ResourceDomain;
  title: string;
  subtitle: string;
  url: string;
  tags: string[];
  metadata: ResourceMetadata;
}): Promise<ResourceItem> {
  if (!isCloudBlobEnabled()) {
    return createLocalResource({
      domain: input.domain,
      title: input.title,
      subtitle: input.subtitle,
      url: input.url,
      status: "active",
      tags: input.tags,
      metadata: input.metadata,
    });
  }
  delete getCacheStore()[ITEMS_BLOB_KEY];
  const existing = await getResourcesPersistent();
  const now = new Date().toISOString();
  const item: ResourceItem = {
    id: `res-${crypto.randomBytes(5).toString("hex")}`,
    domain: input.domain,
    title: input.title,
    subtitle: input.subtitle,
    url: input.url,
    localPath: "",
    launchUri: "",
    status: "active",
    isPinned: false,
    isFavorite: false,
    tags: input.tags,
    notes: "",
    accentColor: "#A855F7",
    launchCount: 0,
    lastOpenedAt: null,
    metadata: input.metadata,
    createdAt: now,
    updatedAt: now,
  };
  await writeJsonBlob(ITEMS_BLOB_KEY, [item, ...existing]);
  return item;
}

export async function deleteResourcePersistent(id: string): Promise<boolean> {
  if (!isCloudBlobEnabled()) {
    return deleteLocalResource(id, true);
  }
  delete getCacheStore()[ITEMS_BLOB_KEY];
  const existing = await getResourcesPersistent();
  const next = existing.filter((r) => r.id !== id);
  if (next.length === existing.length) return false;
  await writeJsonBlob(ITEMS_BLOB_KEY, next);
  return true;
}
