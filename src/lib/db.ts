import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import {
  ActivityLog,
  AnalyticsSummary,
  ApiKeyRecord,
  AuthUserProfile,
  BackupRecord,
  BookmarkFolderItem,
  CalendarCategory,
  CalendarEventItem,
  DOMAIN_CATALOG,
  FeatureFlagRecord,
  FocusSession,
  GoalItem,
  NotificationItem,
  ProjectMilestoneItem,
  ResourceDomain,
  ResourceItem,
  ResourceMetadata,
  SecurityAuditRecord,
  TaskItem,
  VaultItemDecrypted,
  VaultItemSummary,
  WorkspaceSettings,
} from "./types";
import {
  createPassphraseVerifier,
  decryptSecret,
  deriveVaultKey,
  encryptSecret,
  generateApiKeyToken,
  generateSaltHex,
  verifyApiKeyHash,
  verifyPassphraseVerifier,
} from "./crypto";
import { logStructured } from "./logger";
import { generateOpaqueToken, hashOpaqueToken, hashPassword, UserRole, verifyPassword } from "./auth";

declare global {
  var __akiDb: DatabaseSync | undefined;
  var __akiDbPath: string | undefined;
  var __akiVaultKey: Buffer | null | undefined;
  var __akiShutdownRegistered: boolean | undefined;
}

const DEFAULT_SETTINGS: WorkspaceSettings = {
  displayName: "Ansh",
  workspaceTitle: "AI Ka Istemaal",
  tagline: "Your Entire Digital World. One Command Center.",
  accentPreset: "electric",
  density: "comfortable",
  backdrop3d: true,
  bootAnimation: true,
  localLauncherEnabled: true,
};

function getDbPath(): string {
  if (process.env.AKI_DB_PATH) return process.env.AKI_DB_PATH;
  if (process.env.VERCEL) return path.join("/tmp", "aki-data", "aki.db");
  return path.join(process.cwd(), "data", "aki.db");
}

export function getDb(): DatabaseSync {
  const targetPath = getDbPath();
  if (globalThis.__akiDb && globalThis.__akiDbPath === targetPath) {
    return globalThis.__akiDb;
  }

  if (targetPath !== ":memory:") {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }

  const db = new DatabaseSync(targetPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  initSchema(db);
  runMigrations(db);
  seedInitialData(db);

  if (!globalThis.__akiShutdownRegistered && process.env.NODE_ENV !== "test") {
    globalThis.__akiShutdownRegistered = true;
    const shutdown = () => {
      try {
        globalThis.__akiDb?.close();
      } catch {
        // ignore close errors
      }
    };
    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);
  }

  globalThis.__akiDb = db;
  globalThis.__akiDbPath = targetPath;
  return db;
}

export function resetDbInstanceForTests(): void {
  if (globalThis.__akiDb) {
    try {
      globalThis.__akiDb.close();
    } catch {
      // ignore close errors during test teardown
    }
  }
  globalThis.__akiDb = undefined;
  globalThis.__akiDbPath = undefined;
  globalThis.__akiVaultKey = null;
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS resources (
      id TEXT PRIMARY KEY,
      domain TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      url TEXT NOT NULL DEFAULT '',
      local_path TEXT NOT NULL DEFAULT '',
      launch_uri TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      is_pinned INTEGER NOT NULL DEFAULT 0,
      is_favorite INTEGER NOT NULL DEFAULT 0,
      tags TEXT NOT NULL DEFAULT '[]',
      notes TEXT NOT NULL DEFAULT '',
      accent_color TEXT NOT NULL DEFAULT '#6C8CFF',
      launch_count INTEGER NOT NULL DEFAULT 0,
      last_opened_at TEXT,
      metadata TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_resources_domain ON resources(domain);
    CREATE INDEX IF NOT EXISTS idx_resources_pinned ON resources(is_pinned);

    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'General',
      target_value INTEGER NOT NULL DEFAULT 100,
      current_value INTEGER NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT '%',
      deadline TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'inbox',
      priority TEXT NOT NULL DEFAULT 'P2',
      due_date TEXT,
      goal_id TEXT,
      resource_id TEXT,
      tags TEXT NOT NULL DEFAULT '[]',
      completed_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS focus_sessions (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL,
      mode TEXT NOT NULL DEFAULT 'deep_work',
      task_id TEXT,
      completed_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      domain TEXT NOT NULL,
      title TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS vault_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      salt_hex TEXT NOT NULL,
      verifier_hex TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS vault_entries (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'credential',
      username TEXT NOT NULL DEFAULT '',
      encrypted_payload TEXT NOT NULL,
      iv TEXT NOT NULL,
      auth_tag TEXT NOT NULL,
      resource_id TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workspace_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS api_keys (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      key_prefix TEXT NOT NULL,
      salt_hex TEXT NOT NULL,
      hash_hex TEXT NOT NULL,
      scopes TEXT NOT NULL DEFAULT '["read","write"]',
      last_used_at TEXT,
      created_at TEXT NOT NULL,
      revoked_at TEXT
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      severity TEXT NOT NULL DEFAULT 'info',
      target TEXT NOT NULL DEFAULT '',
      details TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS feature_flags (
      key TEXT PRIMARY KEY,
      enabled INTEGER NOT NULL DEFAULT 1,
      description TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS engineering_checklist (
      id TEXT PRIMARY KEY,
      checked INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );
  `);
}

function hasColumn(db: DatabaseSync, table: string, column: string): boolean {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  return cols.some((c) => c.name === column);
}

function runMigrations(db: DatabaseSync): void {
  const applied = new Set(
    (db.prepare("SELECT version FROM schema_migrations").all() as Array<{ version: string }>).map((r) => r.version)
  );
  const now = new Date().toISOString();

  if (!applied.has("001_initial")) {
    db.prepare("INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)").run("001_initial", now);
  }

  if (!applied.has("002_soft_deletes_security_ops")) {
    if (!hasColumn(db, "resources", "deleted_at")) {
      db.exec("ALTER TABLE resources ADD COLUMN deleted_at TEXT;");
    }
    if (!hasColumn(db, "tasks", "deleted_at")) {
      db.exec("ALTER TABLE tasks ADD COLUMN deleted_at TEXT;");
    }
    db.exec("CREATE INDEX IF NOT EXISTS idx_resources_deleted ON resources(deleted_at);");
    db.exec("CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);");

    const seedFlag = db.prepare(
      "INSERT OR IGNORE INTO feature_flags (key, enabled, description, updated_at) VALUES (?, ?, ?, ?)"
    );
    seedFlag.run("soft_delete_trash", 1, "Send deleted items to Trash before permanent purge", now);
    seedFlag.run("rate_limiting", 1, "Enforce sliding-window API rate limits (HTTP 429)", now);
    seedFlag.run("idempotency_cache", 1, "Deduplicate POST mutations carrying Idempotency-Key", now);
    seedFlag.run("local_folder_bridge", 1, "Allow opening verified local project directories", now);
    seedFlag.run("orbital_3d_backdrop", 1, "Render Three.js WebGL orbital telemetry backdrop", now);

    db.prepare("INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)").run(
      "002_soft_deletes_security_ops",
      now
    );
  }

  if (!applied.has("003_calendar_and_milestones")) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS calendar_events (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        event_date TEXT NOT NULL,
        start_time TEXT NOT NULL DEFAULT '09:00',
        end_time TEXT NOT NULL DEFAULT '10:00',
        category TEXT NOT NULL DEFAULT 'focus',
        linked_id TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_calendar_date ON calendar_events(event_date);
    `);

    const calCount = db.prepare("SELECT COUNT(*) as cnt FROM calendar_events").get() as { cnt: number };
    if (calCount.cnt === 0) {
      const today = new Date();
      const isoDay = (offset: number) => {
        const d = new Date(today);
        d.setDate(d.getDate() + offset);
        return d.toISOString().slice(0, 10);
      };
      const ins = db.prepare(`
        INSERT INTO calendar_events (id, title, description, event_date, start_time, end_time, category, linked_id, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      ins.run("cal-1", "Workspace Architecture Review", "Deep work polish on design tokens and navigation shell.", isoDay(0), "10:00", "11:30", "focus", null, now, now);
      ins.run("cal-2", "MIT 6.5840 Raft Lab", "Implement snapshot compaction & log persistence.", isoDay(1), "14:00", "16:00", "learning", null, now, now);
      ins.run("cal-3", "Vault Passphrase Audit", "Review API keys, 2FA coverage & encrypted backup snapshot.", isoDay(2), "09:30", "10:15", "deadline", "task-1", now, now);
      ins.run("cal-4", "Weekly Review & Goal Calibration", "Close shipped tasks and adjust monthly milestones.", isoDay(5), "18:00", "19:00", "personal", null, now, now);
    }

    db.prepare("INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)").run(
      "003_calendar_and_milestones",
      now
    );
  }

  if (!applied.has("004_auth_profiles_notifications_folders")) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        password_salt TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'owner' CHECK (role IN ('owner', 'member', 'viewer')),
        email_verified INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS profiles (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        display_name TEXT NOT NULL DEFAULT 'Ansh',
        timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS auth_sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash TEXT NOT NULL UNIQUE,
        expires_at TEXT NOT NULL,
        revoked_at TEXT,
        user_agent TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS auth_tokens (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash TEXT NOT NULL UNIQUE,
        kind TEXT NOT NULL CHECK (kind IN ('magic_link', 'password_reset')),
        expires_at TEXT NOT NULL,
        used_at TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS project_milestones (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        due_date TEXT,
        completed INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS bookmark_folders (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        color TEXT NOT NULL DEFAULT '#38BDF8',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'info',
        read_at TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS user_integrations (
        id TEXT PRIMARY KEY,
        provider TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL DEFAULT 'configured',
        config_json TEXT NOT NULL DEFAULT '{}',
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
      CREATE INDEX IF NOT EXISTS idx_sessions_user ON auth_sessions(user_id);
      CREATE INDEX IF NOT EXISTS idx_tokens_hash ON auth_tokens(token_hash);
      CREATE INDEX IF NOT EXISTS idx_milestones_proj ON project_milestones(project_id);
      CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read_at);
    `);

    const folderStmt = db.prepare("INSERT OR IGNORE INTO bookmark_folders (id, name, color, created_at) VALUES (?, ?, ?, ?)");
    folderStmt.run("fld-ai", "AI & Engineering", "#38BDF8", now);
    folderStmt.run("fld-design", "Design Systems", "#6C8CFF", now);
    folderStmt.run("fld-reading", "Daily Reading", "#2DD4BF", now);

    const notifCount = db.prepare("SELECT COUNT(*) as cnt FROM notifications").get() as { cnt: number };
    if (notifCount.cnt === 0) {
      db.prepare("INSERT INTO notifications (id, title, message, category, read_at, created_at) VALUES (?, ?, ?, ?, NULL, ?)").run(
        "ntf-welcome",
        "AKI v2.0 Production Hardening Active",
        "Zod validation, signed HttpOnly sessions, OpenAPI spec, and SQLite migrations 001–004 are active.",
        "security",
        now
      );
    }

    db.prepare(
      "INSERT OR IGNORE INTO user_integrations (id, provider, status, config_json, updated_at) VALUES (?, ?, ?, ?, ?)"
    ).run("int-sqlite", "local_sqlite_wal", "connected", JSON.stringify({ mode: "WAL", schema: "004" }), now);

    db.prepare("INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)").run(
      "004_auth_profiles_notifications_folders",
      now
    );
  }

  if (!applied.has("005_ai_assistant_memory_usage")) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS ai_conversations (
        id TEXT PRIMARY KEY,
        owner_key TEXT NOT NULL DEFAULT 'local-owner',
        title TEXT NOT NULL,
        mode TEXT NOT NULL DEFAULT 'assistant',
        model_id TEXT NOT NULL DEFAULT 'aki-local-core',
        pinned INTEGER NOT NULL DEFAULT 0,
        archived INTEGER NOT NULL DEFAULT 0,
        summary TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS ai_messages (
        id TEXT PRIMARY KEY,
        conversation_id TEXT NOT NULL,
        owner_key TEXT NOT NULL DEFAULT 'local-owner',
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        model_id TEXT NOT NULL DEFAULT '',
        provider TEXT NOT NULL DEFAULT '',
        tool_calls_json TEXT NOT NULL DEFAULT '[]',
        attachments_json TEXT NOT NULL DEFAULT '[]',
        citations_json TEXT NOT NULL DEFAULT '[]',
        feedback TEXT DEFAULT NULL,
        tokens_in INTEGER NOT NULL DEFAULT 0,
        tokens_out INTEGER NOT NULL DEFAULT 0,
        cost_usd REAL NOT NULL DEFAULT 0,
        latency_ms INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        FOREIGN KEY (conversation_id) REFERENCES ai_conversations(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS ai_memories (
        id TEXT PRIMARY KEY,
        owner_key TEXT NOT NULL DEFAULT 'local-owner',
        layer TEXT NOT NULL DEFAULT 'long',
        scope_ref TEXT NOT NULL DEFAULT '',
        label TEXT NOT NULL,
        content TEXT NOT NULL,
        source TEXT NOT NULL DEFAULT 'user',
        enabled INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS ai_preferences (
        owner_key TEXT PRIMARY KEY,
        enabled_memory INTEGER NOT NULL DEFAULT 1,
        preferred_language TEXT NOT NULL DEFAULT 'auto',
        response_style TEXT NOT NULL DEFAULT 'balanced',
        response_length TEXT NOT NULL DEFAULT 'medium',
        custom_instructions TEXT NOT NULL DEFAULT '',
        default_model TEXT NOT NULL DEFAULT 'aki-local-core',
        temperature REAL NOT NULL DEFAULT 0.4,
        max_tokens INTEGER NOT NULL DEFAULT 1400,
        voice_lang TEXT NOT NULL DEFAULT 'en-IN',
        voice_enabled INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS ai_usage_logs (
        id TEXT PRIMARY KEY,
        owner_key TEXT NOT NULL DEFAULT 'local-owner',
        provider TEXT NOT NULL,
        model_id TEXT NOT NULL,
        tokens_in INTEGER NOT NULL DEFAULT 0,
        tokens_out INTEGER NOT NULL DEFAULT 0,
        estimated_cost_usd REAL NOT NULL DEFAULT 0,
        latency_ms INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'ok',
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_ai_conv_owner ON ai_conversations(owner_key, pinned, updated_at);
      CREATE INDEX IF NOT EXISTS idx_ai_msg_conv ON ai_messages(conversation_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_ai_mem_owner ON ai_memories(owner_key, layer, enabled);
      CREATE INDEX IF NOT EXISTS idx_ai_usage_owner ON ai_usage_logs(owner_key, created_at);
    `);

    db.prepare("INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)").run(
      "005_ai_assistant_memory_usage",
      now
    );
  }

  if (!applied.has("006_clean_default_projects")) {
    db.prepare("UPDATE calendar_events SET linked_id = NULL WHERE linked_id IN ('res-aki-core', 'res-neural-notes')").run();
    db.prepare("UPDATE tasks SET resource_id = NULL WHERE resource_id IN ('res-aki-core', 'res-neural-notes')").run();
    db.prepare("DELETE FROM resources WHERE id IN ('res-aki-core', 'res-neural-notes')").run();
    db.prepare("INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)").run(
      "006_clean_default_projects",
      now
    );
  }

  if (!applied.has("007_clean_indexed_assets")) {
    const seededIdsSql = `
      'res-linear', 'res-figma', 'res-hackernews', 'res-mdn',
      'res-2048-arena', 'res-lichess', 'res-cyberpunk', 'res-elden-ring',
      'res-course-systems', 'res-course-shaders', 'res-learn-patterns',
      'res-social-github', 'res-social-x', 'res-dev-vscode', 'res-dev-vercel',
      'res-prod-notion', 'res-bm-awesome-ai', 'res-dig-brand-kit', 'res-dig-prompts'
    `;
    db.prepare(`UPDATE calendar_events SET linked_id = NULL WHERE linked_id IN (${seededIdsSql})`).run();
    db.prepare(`UPDATE tasks SET resource_id = NULL WHERE resource_id IN (${seededIdsSql})`).run();
    db.prepare(`DELETE FROM resources WHERE id IN (${seededIdsSql})`).run();
    db.prepare("INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)").run(
      "007_clean_indexed_assets",
      now
    );
  }

  if (!applied.has("008_security_hardening")) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS rate_limits (
        bucket_key TEXT PRIMARY KEY,
        count INTEGER NOT NULL,
        reset_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS auth_lockouts (
        scope TEXT PRIMARY KEY,
        failures INTEGER NOT NULL,
        locked_until INTEGER NOT NULL
      );
    `);

    db.prepare("INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)").run(
      "008_security_hardening",
      now
    );
  }

  if (!applied.has("009_blogs_table")) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS blogs (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        image_url TEXT NOT NULL DEFAULT '',
        posted_by TEXT NOT NULL DEFAULT 'Ansh',
        views INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_blogs_created_at ON blogs(created_at DESC);
    `);

    db.prepare("INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)").run(
      "009_blogs_table",
      now
    );
  }

  if (!applied.has("010_user_otp_auth")) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS site_users (
        id TEXT PRIMARY KEY,
        provider TEXT NOT NULL CHECK(provider IN ('google', 'apple', 'mobile')),
        identifier TEXT UNIQUE NOT NULL,
        display_name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS site_otp_codes (
        id TEXT PRIMARY KEY,
        provider TEXT NOT NULL,
        identifier TEXT NOT NULL,
        purpose TEXT NOT NULL CHECK(purpose IN ('login', 'signup')),
        code_hash TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        consumed_at TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS site_sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        token_hash TEXT UNIQUE NOT NULL,
        created_at TEXT NOT NULL,
        revoked_at TEXT,
        FOREIGN KEY (user_id) REFERENCES site_users(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_site_otp_lookup ON site_otp_codes(identifier, purpose, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_site_sessions_token ON site_sessions(token_hash);
    `);

    db.prepare("INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (?, ?)").run(
      "010_user_otp_auth",
      now
    );
  }
}

export function getSchemaVersion(): string {
  const db = getDb();
  const row = db.prepare("SELECT version FROM schema_migrations ORDER BY version DESC LIMIT 1").get() as
    | { version: string }
    | undefined;
  return row?.version ?? "001_initial";
}

function daysAgoIso(days: number, hourOffset = 10): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  d.setUTCHours(hourOffset, 15, 0, 0);
  return d.toISOString();
}

function seedInitialData(db: DatabaseSync): void {
  const settingsRow = db.prepare("SELECT COUNT(*) as cnt FROM workspace_settings").get() as { cnt: number };
  if (settingsRow.cnt > 0) return;

  const now = new Date().toISOString();

  // Settings
  const insertSetting = db.prepare("INSERT OR IGNORE INTO workspace_settings (key, value) VALUES (?, ?)");
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
    insertSetting.run(k, JSON.stringify(v));
  }

  // Start clean with 0 pre-seeded indexed assets so users populate their own resources
  const seedResources: Array<Omit<ResourceItem, "createdAt" | "updatedAt">> = [];

  const insertResource = db.prepare(`
    INSERT INTO resources (
      id, domain, title, subtitle, url, local_path, launch_uri, status,
      is_pinned, is_favorite, tags, notes, accent_color, launch_count,
      last_opened_at, metadata, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const r of seedResources) {
    insertResource.run(
      r.id,
      r.domain,
      r.title,
      r.subtitle,
      r.url,
      r.localPath,
      r.launchUri,
      r.status,
      r.isPinned ? 1 : 0,
      r.isFavorite ? 1 : 0,
      JSON.stringify(r.tags),
      r.notes,
      r.accentColor,
      r.launchCount,
      r.lastOpenedAt,
      JSON.stringify(r.metadata),
      now,
      now
    );
  }

  // Goals
  const insertGoal = db.prepare(`
    INSERT INTO goals (id, title, category, target_value, current_value, unit, deadline, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertGoal.run("goal-aki", "Ship AKI Command Center v1.0", "Engineering", 100, 88, "%", "2026-12-31", "active", now, now);
  insertGoal.run("goal-dist", "Complete MIT Distributed Systems Labs", "Learning", 20, 11, "lectures", "2027-01-30", "active", now, now);
  insertGoal.run("goal-focus", "Log 25 Hours of Deep Work This Month", "Focus", 1500, 940, "mins", "2026-12-31", "active", now, now);

  // Tasks
  const insertTask = db.prepare(`
    INSERT INTO tasks (id, title, description, status, priority, due_date, goal_id, resource_id, tags, completed_at, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertTask.run(
    "task-1",
    "Configure Encrypted Vault Master Passphrase",
    "Set your master passphrase in Security & Vault to store sensitive API tokens with AES-256-GCM.",
    "in_progress",
    "P1",
    "2026-12-16",
    "goal-aki",
    null,
    JSON.stringify(["security", "vault"]),
    null,
    now,
    now
  );
  insertTask.run(
    "task-2",
    "Finish Raft Snapshotting Lecture & Notes",
    "Watch lecture 12 and summarize log compaction edge cases.",
    "inbox",
    "P1",
    "2026-12-18",
    "goal-dist",
    null,
    JSON.stringify(["learning", "systems"]),
    null,
    now,
    now
  );
  insertTask.run(
    "task-3",
    "Organize Steam & Browser Arcade Shortcuts",
    "Add remaining PC game launch URIs to the Arcade Hub.",
    "inbox",
    "P3",
    "2026-12-20",
    null,
    null,
    JSON.stringify(["arcade", "pc-games"]),
    null,
    now,
    now
  );
  insertTask.run(
    "task-4",
    "Export AKI SVG & PNG Brand Package",
    "Verify primary, compact, monochrome, and app icon exports across light and dark backgrounds.",
    "done",
    "P2",
    "2026-12-15",
    "goal-aki",
    null,
    JSON.stringify(["brand", "design"]),
    daysAgoIso(0, 11),
    now,
    now
  );

  // Focus sessions across the last 7 days
  const insertFocus = db.prepare(`
    INSERT INTO focus_sessions (id, label, duration_minutes, mode, task_id, completed_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const focusSeeds = [
    ["foc-1", "AKI Architecture & Design System", 50, "deep_work", "task-4", daysAgoIso(6, 10)],
    ["foc-2", "Distributed Systems Lab 3", 45, "deep_work", "task-2", daysAgoIso(5, 15)],
    ["foc-3", "GLSL Shaders Practice", 25, "pomodoro", null, daysAgoIso(4, 18)],
    ["foc-4", "HyperGraph Indexing", 60, "deep_work", null, daysAgoIso(3, 11)],
    ["foc-5", "Vault Cryptography Spec", 40, "sprint", "task-1", daysAgoIso(2, 14)],
    ["foc-6", "Command Palette UX", 55, "deep_work", null, daysAgoIso(1, 16)],
    ["foc-7", "AKI Brand Studio Polish", 45, "deep_work", "task-4", daysAgoIso(0, 10)],
  ] as const;
  for (const [id, label, mins, mode, taskId, completedAt] of focusSeeds) {
    insertFocus.run(id, label, mins, mode, taskId, completedAt);
  }

  // Activity logs across last 7 days
  const insertActivity = db.prepare(`
    INSERT INTO activity_logs (id, event_type, domain, title, duration_minutes, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const activitySeeds = [
    ["act-1", "launch", "dev_tool", "Visual Studio Code", 0, daysAgoIso(6, 9)],
    ["act-2", "focus", "software_project", "AKI Architecture & Design System", 50, daysAgoIso(6, 10)],
    ["act-3", "launch", "online_course", "Distributed Systems Engineering", 0, daysAgoIso(5, 14)],
    ["act-4", "focus", "online_course", "Distributed Systems Lab 3", 45, daysAgoIso(5, 15)],
    ["act-5", "launch", "web_app", "Figma", 0, daysAgoIso(4, 13)],
    ["act-8", "focus", "software_project", "Vault Cryptography Spec", 40, daysAgoIso(2, 14)],
    ["act-9", "launch", "web_app", "Linear", 0, daysAgoIso(1, 9)],
    ["act-10", "course_progress", "online_course", "Three.js & WebGL Shaders Mastery", 0, daysAgoIso(1, 17)],
    ["act-11", "task_done", "task_goal", "Export AKI SVG & PNG Brand Package", 0, daysAgoIso(0, 11)],
    ["act-12", "launch", "software_project", "AI Ka Istemaal (AKI)", 0, daysAgoIso(0, 12)],
  ] as const;
  for (const [id, ev, dom, title, mins, created] of activitySeeds) {
    insertActivity.run(id, ev, dom, title, mins, created);
  }
}

function mapResourceRow(row: Record<string, unknown>): ResourceItem {
  return {
    id: String(row.id),
    domain: row.domain as ResourceDomain,
    title: String(row.title),
    subtitle: String(row.subtitle ?? ""),
    url: String(row.url ?? ""),
    localPath: String(row.local_path ?? ""),
    launchUri: String(row.launch_uri ?? ""),
    status: row.status as ResourceItem["status"],
    isPinned: Boolean(row.is_pinned),
    isFavorite: Boolean(row.is_favorite),
    tags: safeParseJson<string[]>(row.tags, []),
    notes: String(row.notes ?? ""),
    accentColor: String(row.accent_color ?? "#6C8CFF"),
    launchCount: Number(row.launch_count ?? 0),
    lastOpenedAt: row.last_opened_at ? String(row.last_opened_at) : null,
    metadata: safeParseJson<ResourceMetadata>(row.metadata, {}),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapTaskRow(row: Record<string, unknown>): TaskItem {
  return {
    id: String(row.id),
    title: String(row.title),
    description: String(row.description ?? ""),
    status: row.status as TaskItem["status"],
    priority: row.priority as TaskItem["priority"],
    dueDate: row.due_date ? String(row.due_date) : null,
    goalId: row.goal_id ? String(row.goal_id) : null,
    resourceId: row.resource_id ? String(row.resource_id) : null,
    tags: safeParseJson<string[]>(row.tags, []),
    completedAt: row.completed_at ? String(row.completed_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapGoalRow(row: Record<string, unknown>): GoalItem {
  return {
    id: String(row.id),
    title: String(row.title),
    category: String(row.category ?? "General"),
    targetValue: Number(row.target_value ?? 100),
    currentValue: Number(row.current_value ?? 0),
    unit: String(row.unit ?? "%"),
    deadline: row.deadline ? String(row.deadline) : null,
    status: row.status as GoalItem["status"],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function safeParseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== "string") return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function logActivity(
  eventType: ActivityLog["eventType"],
  domain: ActivityLog["domain"],
  title: string,
  durationMinutes = 0
): void {
  const db = getDb();
  db.prepare(
    "INSERT INTO activity_logs (id, event_type, domain, title, duration_minutes, created_at) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(`act-${crypto.randomUUID().slice(0, 8)}`, eventType, domain, title, durationMinutes, new Date().toISOString());
}

// --- Resources CRUD ---
export function listResources(filter?: { domain?: string; q?: string; pinnedOnly?: boolean }): ResourceItem[] {
  const db = getDb();
  const clauses: string[] = ["deleted_at IS NULL"];
  const params: (string | number)[] = [];

  if (filter?.domain && filter.domain !== "all") {
    clauses.push("domain = ?");
    params.push(filter.domain);
  }
  if (filter?.pinnedOnly) {
    clauses.push("is_pinned = 1");
  }
  if (filter?.q) {
    clauses.push("(LOWER(title) LIKE ? OR LOWER(subtitle) LIKE ? OR LOWER(tags) LIKE ? OR LOWER(notes) LIKE ?)");
    const like = `%${filter.q.toLowerCase()}%`;
    params.push(like, like, like, like);
  }

  const where = `WHERE ${clauses.join(" AND ")}`;
  const sql = `SELECT * FROM resources ${where} ORDER BY is_pinned DESC, launch_count DESC, updated_at DESC`;
  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;
  return rows.map(mapResourceRow);
}

export function listTrashedResources(): ResourceItem[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM resources WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC")
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapResourceRow);
}

export function getResourceById(id: string): ResourceItem | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM resources WHERE id = ? AND deleted_at IS NULL").get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? mapResourceRow(row) : null;
}

export function createResource(input: {
  domain: ResourceDomain;
  title: string;
  subtitle?: string;
  url?: string;
  localPath?: string;
  launchUri?: string;
  status?: ResourceItem["status"];
  isPinned?: boolean;
  isFavorite?: boolean;
  tags?: string[];
  notes?: string;
  accentColor?: string;
  metadata?: ResourceMetadata;
}): ResourceItem {
  const db = getDb();
  const id = `res-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO resources (
      id, domain, title, subtitle, url, local_path, launch_uri, status,
      is_pinned, is_favorite, tags, notes, accent_color, launch_count,
      last_opened_at, metadata, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, ?, ?, ?)
  `).run(
    id,
    input.domain,
    input.title.trim(),
    (input.subtitle ?? "").trim(),
    (input.url ?? "").trim(),
    (input.localPath ?? "").trim(),
    (input.launchUri ?? "").trim(),
    input.status ?? "active",
    input.isPinned ? 1 : 0,
    input.isFavorite ? 1 : 0,
    JSON.stringify(input.tags ?? []),
    (input.notes ?? "").trim(),
    input.accentColor ?? "#6C8CFF",
    JSON.stringify(input.metadata ?? {}),
    now,
    now
  );

  logActivity("create", input.domain, input.title.trim());
  return getResourceById(id)!;
}

export function updateResource(
  id: string,
  patch: Partial<Omit<ResourceItem, "id" | "createdAt" | "updatedAt">>
): ResourceItem | null {
  const existing = getResourceById(id);
  if (!existing) return null;

  const db = getDb();
  const now = new Date().toISOString();
  const merged: ResourceItem = {
    ...existing,
    ...patch,
    metadata: patch.metadata ? { ...existing.metadata, ...patch.metadata } : existing.metadata,
    tags: patch.tags ?? existing.tags,
    updatedAt: now,
  };

  db.prepare(`
    UPDATE resources SET
      domain = ?, title = ?, subtitle = ?, url = ?, local_path = ?, launch_uri = ?,
      status = ?, is_pinned = ?, is_favorite = ?, tags = ?, notes = ?, accent_color = ?,
      launch_count = ?, last_opened_at = ?, metadata = ?, updated_at = ?
    WHERE id = ?
  `).run(
    merged.domain,
    merged.title,
    merged.subtitle,
    merged.url,
    merged.localPath,
    merged.launchUri,
    merged.status,
    merged.isPinned ? 1 : 0,
    merged.isFavorite ? 1 : 0,
    JSON.stringify(merged.tags),
    merged.notes,
    merged.accentColor,
    merged.launchCount,
    merged.lastOpenedAt,
    JSON.stringify(merged.metadata),
    now,
    id
  );

  return getResourceById(id);
}

export function recordResourceLaunch(id: string): ResourceItem | null {
  const existing = getResourceById(id);
  if (!existing) return null;
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare("UPDATE resources SET launch_count = launch_count + 1, last_opened_at = ?, updated_at = ? WHERE id = ?").run(
    now,
    now,
    id
  );
  logActivity("launch", existing.domain, existing.title);
  return getResourceById(id);
}

export function deleteResource(id: string, hard = false): boolean {
  const db = getDb();
  const existing = db.prepare("SELECT title FROM resources WHERE id = ?").get(id) as { title: string } | undefined;
  if (!existing) return false;

  if (hard) {
    const res = db.prepare("DELETE FROM resources WHERE id = ?").run(id);
    recordAuditLog("owner", "resource.purge", "security", existing.title, "Permanently purged resource");
    return Number(res.changes) > 0;
  }

  const now = new Date().toISOString();
  const res = db.prepare("UPDATE resources SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL").run(
    now,
    now,
    id
  );
  if (Number(res.changes) > 0) {
    recordAuditLog("owner", "resource.soft_delete", "info", existing.title, "Moved to Trash");
    return true;
  }
  return false;
}

export function restoreResource(id: string): ResourceItem | null {
  const db = getDb();
  const now = new Date().toISOString();
  const res = db.prepare("UPDATE resources SET deleted_at = NULL, updated_at = ? WHERE id = ? AND deleted_at IS NOT NULL").run(
    now,
    id
  );
  if (Number(res.changes) === 0) return null;
  const restored = getResourceById(id);
  if (restored) {
    recordAuditLog("owner", "resource.restore", "info", restored.title, "Restored from Trash");
  }
  return restored;
}

// --- Tasks & Goals CRUD ---
export function listTasks(): TaskItem[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM tasks WHERE deleted_at IS NULL ORDER BY CASE status WHEN 'in_progress' THEN 0 WHEN 'inbox' THEN 1 WHEN 'blocked' THEN 2 ELSE 3 END, CASE priority WHEN 'P1' THEN 0 WHEN 'P2' THEN 1 ELSE 2 END, created_at DESC")
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapTaskRow);
}

export function createTask(input: {
  title: string;
  description?: string;
  status?: TaskItem["status"];
  priority?: TaskItem["priority"];
  dueDate?: string | null;
  goalId?: string | null;
  resourceId?: string | null;
  tags?: string[];
}): TaskItem {
  const db = getDb();
  const id = `task-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  const status = input.status ?? "inbox";
  const completedAt = status === "done" ? now : null;

  db.prepare(`
    INSERT INTO tasks (id, title, description, status, priority, due_date, goal_id, resource_id, tags, completed_at, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.title.trim(),
    (input.description ?? "").trim(),
    status,
    input.priority ?? "P2",
    input.dueDate ?? null,
    input.goalId ?? null,
    input.resourceId ?? null,
    JSON.stringify(input.tags ?? []),
    completedAt,
    now,
    now
  );

  logActivity("create", "task_goal", input.title.trim());
  const row = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id) as Record<string, unknown>;
  return mapTaskRow(row);
}

export function updateTask(
  id: string,
  patch: Partial<Omit<TaskItem, "id" | "createdAt" | "updatedAt">>
): TaskItem | null {
  const db = getDb();
  const existingRow = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  if (!existingRow) return null;
  const existing = mapTaskRow(existingRow);
  const now = new Date().toISOString();
  const nextStatus = patch.status ?? existing.status;
  const completedAt =
    nextStatus === "done"
      ? existing.completedAt ?? now
      : null;

  db.prepare(`
    UPDATE tasks SET
      title = ?, description = ?, status = ?, priority = ?, due_date = ?,
      goal_id = ?, resource_id = ?, tags = ?, completed_at = ?, updated_at = ?
    WHERE id = ?
  `).run(
    patch.title ?? existing.title,
    patch.description ?? existing.description,
    nextStatus,
    patch.priority ?? existing.priority,
    patch.dueDate !== undefined ? patch.dueDate : existing.dueDate,
    patch.goalId !== undefined ? patch.goalId : existing.goalId,
    patch.resourceId !== undefined ? patch.resourceId : existing.resourceId,
    JSON.stringify(patch.tags ?? existing.tags),
    completedAt,
    now,
    id
  );

  if (existing.status !== "done" && nextStatus === "done") {
    logActivity("task_done", "task_goal", patch.title ?? existing.title);
  }

  const row = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id) as Record<string, unknown>;
  return mapTaskRow(row);
}

export function deleteTask(id: string, hard = false): boolean {
  const db = getDb();
  if (hard) {
    const res = db.prepare("DELETE FROM tasks WHERE id = ?").run(id);
    return Number(res.changes) > 0;
  }
  const now = new Date().toISOString();
  const res = db.prepare("UPDATE tasks SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL").run(
    now,
    now,
    id
  );
  return Number(res.changes) > 0;
}

export function listGoals(): GoalItem[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM goals ORDER BY status ASC, created_at DESC").all() as Array<
    Record<string, unknown>
  >;
  return rows.map(mapGoalRow);
}

export function createGoal(input: {
  title: string;
  category?: string;
  targetValue?: number;
  currentValue?: number;
  unit?: string;
  deadline?: string | null;
}): GoalItem {
  const db = getDb();
  const id = `goal-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO goals (id, title, category, target_value, current_value, unit, deadline, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
  `).run(
    id,
    input.title.trim(),
    input.category ?? "Personal",
    input.targetValue ?? 100,
    input.currentValue ?? 0,
    input.unit ?? "%",
    input.deadline ?? null,
    now,
    now
  );
  const row = db.prepare("SELECT * FROM goals WHERE id = ?").get(id) as Record<string, unknown>;
  return mapGoalRow(row);
}

export function updateGoal(id: string, patch: Partial<Omit<GoalItem, "id" | "createdAt" | "updatedAt">>): GoalItem | null {
  const db = getDb();
  const existingRow = db.prepare("SELECT * FROM goals WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  if (!existingRow) return null;
  const existing = mapGoalRow(existingRow);
  const now = new Date().toISOString();
  const nextCurrent = patch.currentValue ?? existing.currentValue;
  const nextTarget = patch.targetValue ?? existing.targetValue;
  const nextStatus = patch.status ?? (nextCurrent >= nextTarget ? "completed" : existing.status);

  db.prepare(`
    UPDATE goals SET title = ?, category = ?, target_value = ?, current_value = ?, unit = ?, deadline = ?, status = ?, updated_at = ?
    WHERE id = ?
  `).run(
    patch.title ?? existing.title,
    patch.category ?? existing.category,
    nextTarget,
    nextCurrent,
    patch.unit ?? existing.unit,
    patch.deadline !== undefined ? patch.deadline : existing.deadline,
    nextStatus,
    now,
    id
  );

  const row = db.prepare("SELECT * FROM goals WHERE id = ?").get(id) as Record<string, unknown>;
  return mapGoalRow(row);
}

export function deleteGoal(id: string): boolean {
  const db = getDb();
  const res = db.prepare("DELETE FROM goals WHERE id = ?").run(id);
  return Number(res.changes) > 0;
}

// --- Focus Sessions ---
export function listFocusSessions(limit = 15): FocusSession[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM focus_sessions ORDER BY completed_at DESC LIMIT ?").all(limit) as Array<
    Record<string, unknown>
  >;
  return rows.map((r) => ({
    id: String(r.id),
    label: String(r.label),
    durationMinutes: Number(r.duration_minutes),
    mode: r.mode as FocusSession["mode"],
    taskId: r.task_id ? String(r.task_id) : null,
    completedAt: String(r.completed_at),
  }));
}

export function recordFocusSession(input: {
  label: string;
  durationMinutes: number;
  mode?: FocusSession["mode"];
  taskId?: string | null;
}): FocusSession {
  const db = getDb();
  const id = `foc-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  db.prepare(
    "INSERT INTO focus_sessions (id, label, duration_minutes, mode, task_id, completed_at) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(id, input.label.trim() || "Deep Work Session", input.durationMinutes, input.mode ?? "deep_work", input.taskId ?? null, now);

  logActivity("focus", "task_goal", input.label.trim() || "Deep Work Session", input.durationMinutes);
  return {
    id,
    label: input.label.trim() || "Deep Work Session",
    durationMinutes: input.durationMinutes,
    mode: input.mode ?? "deep_work",
    taskId: input.taskId ?? null,
    completedAt: now,
  };
}

// --- Activity & Analytics ---
export function listRecentActivity(limit = 20): ActivityLog[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT ?").all(limit) as Array<
    Record<string, unknown>
  >;
  return rows.map((r) => ({
    id: String(r.id),
    eventType: r.event_type as ActivityLog["eventType"],
    domain: r.domain as ActivityLog["domain"],
    title: String(r.title),
    durationMinutes: Number(r.duration_minutes ?? 0),
    createdAt: String(r.created_at),
  }));
}

export function getAnalyticsSummary(): AnalyticsSummary {
  const resources = listResources();
  const tasks = listTasks();
  const goals = listGoals();
  const focus = listFocusSessions(200);
  const logs = listRecentActivity(300);

  const totalLaunches = resources.reduce((acc, r) => acc + r.launchCount, 0);
  const totalFocusMinutes = focus.reduce((acc, f) => acc + f.durationMinutes, 0);
  const completedTasks = tasks.filter((t) => t.status === "done").length;
  const activeTasks = tasks.filter((t) => t.status !== "done").length;
  const activeGoals = goals.filter((g) => g.status === "active").length;

  const courses = resources.filter((r) => r.domain === "online_course");
  const avgCourseProgress =
    courses.length > 0
      ? Math.round(
          courses.reduce((acc, c) => {
            const total = c.metadata.lessonsTotal || 1;
            const done = c.metadata.lessonsCompleted || 0;
            return acc + Math.min(100, (done / total) * 100);
          }, 0) / courses.length
        )
      : 0;

  const domainBreakdown = DOMAIN_CATALOG.filter((d) => d.id !== "task_goal").map((d) => {
    const items = resources.filter((r) => r.domain === d.id);
    return {
      domain: d.id as ResourceDomain,
      label: d.shortLabel,
      count: items.length,
      launches: items.reduce((acc, r) => acc + r.launchCount, 0),
    };
  });

  // 7-day rolling window
  const weeklyActivity: AnalyticsSummary["weeklyActivity"] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - offset);
    const dayKey = d.toISOString().slice(0, 10);
    const dayLabel = d.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });

    const dayLogs = logs.filter((l) => l.createdAt.slice(0, 10) === dayKey);
    const launches = dayLogs.filter((l) => l.eventType === "launch").length;
    const tasksDone = dayLogs.filter((l) => l.eventType === "task_done").length;
    const focusMinutes = focus
      .filter((f) => f.completedAt.slice(0, 10) === dayKey)
      .reduce((acc, f) => acc + f.durationMinutes, 0);

    weeklyActivity.push({
      day: dayLabel,
      launches,
      focusMinutes,
      tasksDone,
    });
  }

  const topLaunched = [...resources].sort((a, b) => b.launchCount - a.launchCount).slice(0, 6);

  return {
    totalResources: resources.length,
    totalLaunches,
    totalFocusMinutes,
    completedTasks,
    activeTasks,
    activeGoals,
    avgCourseProgress,
    domainBreakdown,
    weeklyActivity,
    topLaunched,
  };
}

// --- Encrypted Vault ---
export function getVaultStatus(): { initialized: boolean; unlocked: boolean; entryCount: number } {
  const db = getDb();
  const cfg = db.prepare("SELECT id FROM vault_config WHERE id = 1").get();
  const countRow = db.prepare("SELECT COUNT(*) as cnt FROM vault_entries").get() as { cnt: number };
  return {
    initialized: Boolean(cfg),
    unlocked: Boolean(globalThis.__akiVaultKey),
    entryCount: Number(countRow.cnt ?? 0),
  };
}

export function initializeVault(passphrase: string): void {
  if (passphrase.length < 6) {
    throw new Error("Master passphrase must be at least 6 characters.");
  }
  const db = getDb();
  const existing = db.prepare("SELECT id FROM vault_config WHERE id = 1").get();
  if (existing) {
    throw new Error("Vault is already initialized.");
  }

  const saltHex = generateSaltHex();
  const key = deriveVaultKey(passphrase, saltHex);
  const verifierHex = createPassphraseVerifier(key, saltHex);

  db.prepare("INSERT INTO vault_config (id, salt_hex, verifier_hex, updated_at) VALUES (1, ?, ?, ?)").run(
    saltHex,
    verifierHex,
    new Date().toISOString()
  );
  globalThis.__akiVaultKey = key;
  logActivity("vault_unlock", "system", "Encrypted Vault Initialized");
}

export function unlockVault(passphrase: string): boolean {
  const db = getDb();
  const cfg = db.prepare("SELECT salt_hex, verifier_hex FROM vault_config WHERE id = 1").get() as
    | { salt_hex: string; verifier_hex: string }
    | undefined;
  if (!cfg) {
    throw new Error("Vault is not initialized yet.");
  }

  const key = deriveVaultKey(passphrase, cfg.salt_hex);
  const valid = verifyPassphraseVerifier(key, cfg.salt_hex, cfg.verifier_hex);
  if (!valid) {
    return false;
  }

  globalThis.__akiVaultKey = key;
  logActivity("vault_unlock", "system", "Encrypted Vault Unlocked");
  return true;
}

export function lockVault(): void {
  globalThis.__akiVaultKey = null;
}

export function listVaultEntries(): { summaries: VaultItemSummary[]; decrypted: VaultItemDecrypted[] | null } {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM vault_entries ORDER BY updated_at DESC").all() as Array<Record<string, unknown>>;
  const summaries: VaultItemSummary[] = rows.map((r) => ({
    id: String(r.id),
    label: String(r.label),
    category: r.category as VaultItemSummary["category"],
    username: String(r.username ?? ""),
    resourceId: r.resource_id ? String(r.resource_id) : null,
    updatedAt: String(r.updated_at),
  }));

  const key = globalThis.__akiVaultKey;
  if (!key) {
    return { summaries, decrypted: null };
  }

  const decrypted: VaultItemDecrypted[] = rows.map((r, idx) => {
    const rawJson = decryptSecret(String(r.encrypted_payload), String(r.iv), String(r.auth_tag), key);
    const parsed = JSON.parse(rawJson) as { secretValue: string; notes: string };
    return {
      ...summaries[idx],
      secretValue: parsed.secretValue,
      notes: parsed.notes ?? "",
    };
  });

  return { summaries, decrypted };
}

export function createVaultEntry(input: {
  label: string;
  category: VaultItemSummary["category"];
  username?: string;
  secretValue: string;
  notes?: string;
  resourceId?: string | null;
}): VaultItemSummary {
  const key = globalThis.__akiVaultKey;
  if (!key) {
    throw new Error("Vault is locked. Unlock it before storing secrets.");
  }
  const db = getDb();
  const id = `vlt-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  const payload = JSON.stringify({ secretValue: input.secretValue, notes: input.notes ?? "" });
  const { ciphertext, iv, authTag } = encryptSecret(payload, key);

  db.prepare(`
    INSERT INTO vault_entries (id, label, category, username, encrypted_payload, iv, auth_tag, resource_id, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.label.trim(),
    input.category,
    (input.username ?? "").trim(),
    ciphertext,
    iv,
    authTag,
    input.resourceId ?? null,
    now
  );

  return {
    id,
    label: input.label.trim(),
    category: input.category,
    username: (input.username ?? "").trim(),
    resourceId: input.resourceId ?? null,
    updatedAt: now,
  };
}

export function deleteVaultEntry(id: string): boolean {
  if (!globalThis.__akiVaultKey) {
    throw new Error("Vault is locked.");
  }
  const db = getDb();
  const res = db.prepare("DELETE FROM vault_entries WHERE id = ?").run(id);
  return Number(res.changes) > 0;
}

// --- Settings & Portability ---
export function getWorkspaceSettings(): WorkspaceSettings {
  const db = getDb();
  const rows = db.prepare("SELECT key, value FROM workspace_settings").all() as Array<{ key: string; value: string }>;
  const settings: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    settings[row.key] = safeParseJson(row.value, settings[row.key]);
  }
  return settings as unknown as WorkspaceSettings;
}

export function updateWorkspaceSettings(patch: Partial<WorkspaceSettings>): WorkspaceSettings {
  const db = getDb();
  const stmt = db.prepare("INSERT OR REPLACE INTO workspace_settings (key, value) VALUES (?, ?)");
  for (const [k, v] of Object.entries(patch)) {
    if (v !== undefined) {
      stmt.run(k, JSON.stringify(v));
    }
  }
  return getWorkspaceSettings();
}

export function exportWorkspaceSnapshot() {
  return {
    exportedAt: new Date().toISOString(),
    version: "1.1.0",
    schemaVersion: getSchemaVersion(),
    settings: getWorkspaceSettings(),
    resources: listResources(),
    tasks: listTasks(),
    goals: listGoals(),
    focusSessions: listFocusSessions(500),
    featureFlags: listFeatureFlags(),
  };
}

// --- Audit Logs, API Keys, Feature Flags, Engineering Checklist & Disk Backups ---
export function recordAuditLog(
  actor: string,
  action: string,
  severity: SecurityAuditRecord["severity"],
  target: string,
  details = ""
): void {
  const db = getDb();
  const id = `aud-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  db.prepare(
    "INSERT INTO audit_logs (id, actor, action, severity, target, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run(id, actor, action, severity, target, details, now);
  logStructured(severity === "security" ? "security" : severity, action, { actor, target, details });
}

export function listAuditLogs(limit = 40): SecurityAuditRecord[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?").all(limit) as Array<
    Record<string, unknown>
  >;
  return rows.map((r) => ({
    id: String(r.id),
    actor: String(r.actor),
    action: String(r.action),
    severity: r.severity as SecurityAuditRecord["severity"],
    target: String(r.target ?? ""),
    details: String(r.details ?? ""),
    createdAt: String(r.created_at),
  }));
}

export function createApiKeyRecord(
  name: string,
  scopes: string[] = ["read", "write"]
): { record: ApiKeyRecord; rawKey: string } {
  const db = getDb();
  const id = `key-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  const { rawKey, prefix, saltHex, hashHex } = generateApiKeyToken();

  db.prepare(
    "INSERT INTO api_keys (id, name, key_prefix, salt_hex, hash_hex, scopes, last_used_at, created_at, revoked_at) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, NULL)"
  ).run(id, name.trim(), prefix, saltHex, hashHex, JSON.stringify(scopes), now);

  recordAuditLog("owner", "api_key.created", "security", name.trim(), `Prefix ${prefix}...`);

  return {
    rawKey,
    record: {
      id,
      name: name.trim(),
      keyPrefix: prefix,
      scopes,
      lastUsedAt: null,
      createdAt: now,
      revokedAt: null,
    },
  };
}

export function listApiKeys(): ApiKeyRecord[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM api_keys ORDER BY created_at DESC").all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    keyPrefix: String(r.key_prefix),
    scopes: safeParseJson<string[]>(r.scopes, ["read"]),
    lastUsedAt: r.last_used_at ? String(r.last_used_at) : null,
    createdAt: String(r.created_at),
    revokedAt: r.revoked_at ? String(r.revoked_at) : null,
  }));
}

export function revokeApiKey(id: string): boolean {
  const db = getDb();
  const now = new Date().toISOString();
  const row = db.prepare("SELECT name FROM api_keys WHERE id = ?").get(id) as { name: string } | undefined;
  const res = db.prepare("UPDATE api_keys SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL").run(now, id);
  if (Number(res.changes) > 0 && row) {
    recordAuditLog("owner", "api_key.revoked", "security", row.name, `Key ID ${id}`);
    return true;
  }
  return false;
}

export function rotateApiKey(id: string): { record: ApiKeyRecord; rawKey: string } | null {
  const db = getDb();
  const existing = db.prepare("SELECT name, scopes FROM api_keys WHERE id = ?").get(id) as
    | { name: string; scopes: string }
    | undefined;
  if (!existing) return null;
  revokeApiKey(id);
  const scopes = safeParseJson<string[]>(existing.scopes, ["read", "write"]);
  const rotated = createApiKeyRecord(existing.name, scopes);
  recordAuditLog("owner", "api_key.rotated", "security", existing.name, `Replaced ${id}`);
  return rotated;
}

export function verifyBearerApiKey(rawKey: string): ApiKeyRecord | null {
  if (!rawKey.startsWith("aki_live_")) return null;
  const prefix = rawKey.slice(0, 15);
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM api_keys WHERE key_prefix = ? AND revoked_at IS NULL")
    .all(prefix) as Array<Record<string, unknown>>;

  for (const r of rows) {
    if (verifyApiKeyHash(rawKey, String(r.salt_hex), String(r.hash_hex))) {
      const now = new Date().toISOString();
      db.prepare("UPDATE api_keys SET last_used_at = ? WHERE id = ?").run(now, String(r.id));
      return {
        id: String(r.id),
        name: String(r.name),
        keyPrefix: String(r.key_prefix),
        scopes: safeParseJson<string[]>(r.scopes, ["read"]),
        lastUsedAt: now,
        createdAt: String(r.created_at),
        revokedAt: null,
      };
    }
  }
  return null;
}

export function rotateVaultPassphrase(currentPassphrase: string, newPassphrase: string): void {
  if (newPassphrase.length < 6) {
    throw new Error("New master passphrase must be at least 6 characters.");
  }
  const db = getDb();
  const cfg = db.prepare("SELECT salt_hex, verifier_hex FROM vault_config WHERE id = 1").get() as
    | { salt_hex: string; verifier_hex: string }
    | undefined;
  if (!cfg) throw new Error("Vault is not initialized.");

  const oldKey = deriveVaultKey(currentPassphrase, cfg.salt_hex);
  if (!verifyPassphraseVerifier(oldKey, cfg.salt_hex, cfg.verifier_hex)) {
    throw new Error("Current master passphrase is incorrect.");
  }

  const newSalt = generateSaltHex();
  const newKey = deriveVaultKey(newPassphrase, newSalt);
  const newVerifier = createPassphraseVerifier(newKey, newSalt);
  const now = new Date().toISOString();

  const rows = db.prepare("SELECT id, encrypted_payload, iv, auth_tag FROM vault_entries").all() as Array<{
    id: string;
    encrypted_payload: string;
    iv: string;
    auth_tag: string;
  }>;

  db.exec("BEGIN TRANSACTION;");
  try {
    for (const row of rows) {
      const plaintext = decryptSecret(row.encrypted_payload, row.iv, row.auth_tag, oldKey);
      const reEncrypted = encryptSecret(plaintext, newKey);
      db.prepare("UPDATE vault_entries SET encrypted_payload = ?, iv = ?, auth_tag = ?, updated_at = ? WHERE id = ?").run(
        reEncrypted.ciphertext,
        reEncrypted.iv,
        reEncrypted.authTag,
        now,
        row.id
      );
    }
    db.prepare("UPDATE vault_config SET salt_hex = ?, verifier_hex = ?, updated_at = ? WHERE id = 1").run(
      newSalt,
      newVerifier,
      now
    );
    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }

  globalThis.__akiVaultKey = newKey;
  recordAuditLog("owner", "vault.passphrase_rotated", "security", "Master Vault", `Re-encrypted ${rows.length} entries`);
}

export function listFeatureFlags(): FeatureFlagRecord[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM feature_flags ORDER BY key ASC").all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    key: String(r.key),
    enabled: Boolean(r.enabled),
    description: String(r.description ?? ""),
    updatedAt: String(r.updated_at),
  }));
}

export function setFeatureFlag(key: string, enabled: boolean): FeatureFlagRecord | null {
  const db = getDb();
  const now = new Date().toISOString();
  const res = db.prepare("UPDATE feature_flags SET enabled = ?, updated_at = ? WHERE key = ?").run(
    enabled ? 1 : 0,
    now,
    key
  );
  if (Number(res.changes) === 0) return null;
  recordAuditLog("owner", "feature_flag.updated", "info", key, enabled ? "Enabled" : "Disabled");
  const row = db.prepare("SELECT * FROM feature_flags WHERE key = ?").get(key) as Record<string, unknown>;
  return {
    key: String(row.key),
    enabled: Boolean(row.enabled),
    description: String(row.description ?? ""),
    updatedAt: String(row.updated_at),
  };
}

export function listChecklistStates(): Record<string, { checked: boolean; notes: string }> {
  const db = getDb();
  const rows = db.prepare("SELECT id, checked, notes FROM engineering_checklist").all() as Array<{
    id: string;
    checked: number;
    notes: string;
  }>;
  const out: Record<string, { checked: boolean; notes: string }> = {};
  for (const r of rows) {
    out[r.id] = { checked: Boolean(r.checked), notes: r.notes ?? "" };
  }
  return out;
}

export function setChecklistState(id: string, checked: boolean, notes = ""): void {
  const db = getDb();
  db.prepare(
    "INSERT OR REPLACE INTO engineering_checklist (id, checked, notes, updated_at) VALUES (?, ?, ?, ?)"
  ).run(id, checked ? 1 : 0, notes, new Date().toISOString());
}

function getBackupDir(): string {
  const dbPath = getDbPath();
  if (dbPath === ":memory:") {
    return path.join(process.cwd(), "data", "backups-test");
  }
  return path.join(path.dirname(dbPath), "backups");
}

export function createDiskBackup(): BackupRecord {
  const dir = getBackupDir();
  fs.mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = `aki-snapshot-${stamp}.json`;
  const fullPath = path.join(dir, filename);
  const content = JSON.stringify(exportWorkspaceSnapshot(), null, 2);
  fs.writeFileSync(fullPath, content, "utf8");
  recordAuditLog("owner", "backup.created", "info", filename, `${Buffer.byteLength(content)} bytes`);
  return {
    filename,
    sizeBytes: Buffer.byteLength(content),
    createdAt: new Date().toISOString(),
  };
}

export function listDiskBackups(): BackupRecord[] {
  const dir = getBackupDir();
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((filename) => {
      const st = fs.statSync(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ dir, filename));
      return {
        filename,
        sizeBytes: st.size,
        createdAt: st.mtime.toISOString(),
      };
    })
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, 10);
}

// --- Calendar Events CRUD ---
function mapCalendarRow(row: Record<string, unknown>): CalendarEventItem {
  return {
    id: String(row.id),
    title: String(row.title),
    description: String(row.description ?? ""),
    eventDate: String(row.event_date),
    startTime: String(row.start_time ?? "09:00"),
    endTime: String(row.end_time ?? "10:00"),
    category: row.category as CalendarCategory,
    linkedId: row.linked_id ? String(row.linked_id) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function listCalendarEvents(): CalendarEventItem[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM calendar_events ORDER BY event_date ASC, start_time ASC")
    .all() as Array<Record<string, unknown>>;
  return rows.map(mapCalendarRow);
}

export function createCalendarEvent(input: {
  title: string;
  description?: string;
  eventDate: string;
  startTime?: string;
  endTime?: string;
  category?: CalendarCategory;
  linkedId?: string | null;
}): CalendarEventItem {
  const db = getDb();
  const id = `cal-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO calendar_events (id, title, description, event_date, start_time, end_time, category, linked_id, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.title.trim(),
    (input.description ?? "").trim(),
    input.eventDate,
    input.startTime ?? "09:00",
    input.endTime ?? "10:00",
    input.category ?? "focus",
    input.linkedId ?? null,
    now,
    now
  );
  const row = db.prepare("SELECT * FROM calendar_events WHERE id = ?").get(id) as Record<string, unknown>;
  return mapCalendarRow(row);
}

export function updateCalendarEvent(
  id: string,
  patch: Partial<Omit<CalendarEventItem, "id" | "createdAt" | "updatedAt">>
): CalendarEventItem | null {
  const db = getDb();
  const existingRow = db.prepare("SELECT * FROM calendar_events WHERE id = ?").get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existingRow) return null;
  const existing = mapCalendarRow(existingRow);
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE calendar_events SET title = ?, description = ?, event_date = ?, start_time = ?, end_time = ?, category = ?, linked_id = ?, updated_at = ?
    WHERE id = ?
  `).run(
    patch.title ?? existing.title,
    patch.description ?? existing.description,
    patch.eventDate ?? existing.eventDate,
    patch.startTime ?? existing.startTime,
    patch.endTime ?? existing.endTime,
    patch.category ?? existing.category,
    patch.linkedId !== undefined ? patch.linkedId : existing.linkedId,
    now,
    id
  );
  const row = db.prepare("SELECT * FROM calendar_events WHERE id = ?").get(id) as Record<string, unknown>;
  return mapCalendarRow(row);
}

export function deleteCalendarEvent(id: string): boolean {
  const db = getDb();
  const res = db.prepare("DELETE FROM calendar_events WHERE id = ?").run(id);
  return Number(res.changes) > 0;
}

// --- Authentication, Sessions, Profiles, Milestones, Folders & Notifications ---
export function registerAuthUser(input: {
  email: string;
  password: string;
  displayName?: string;
  role?: UserRole;
  timezone?: string;
}): AuthUserProfile {
  const db = getDb();
  const email = input.email.trim().toLowerCase();
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) {
    throw new Error("An account with this email already exists.");
  }

  const userCount = (db.prepare("SELECT COUNT(*) as cnt FROM users").get() as { cnt: number }).cnt;
  const role: UserRole = userCount === 0 ? "owner" : input.role ?? "member";
  const id = `usr-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  const { saltHex, hashHex } = hashPassword(input.password);
  const displayName = (input.displayName ?? email.split("@")[0]).trim() || "User";

  db.exec("BEGIN TRANSACTION;");
  try {
    db.prepare(
      "INSERT INTO users (id, email, password_hash, password_salt, role, email_verified, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)"
    ).run(id, email, hashHex, saltHex, role, now, now);

    db.prepare("INSERT INTO profiles (user_id, display_name, timezone, updated_at) VALUES (?, ?, ?, ?)").run(
      id,
      displayName,
      input.timezone ?? "UTC",
      now
    );
    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }

  recordAuditLog(email, "auth.registered", "security", id, `Role ${role}`);
  return {
    id,
    email,
    role,
    displayName,
    timezone: input.timezone ?? "UTC",
    emailVerified: true,
    createdAt: now,
  };
}

export function authenticateAuthUser(emailRaw: string, password: string): AuthUserProfile | null {
  const db = getDb();
  const email = emailRaw.trim().toLowerCase();
  const row = db
    .prepare(
      "SELECT u.id, u.email, u.password_hash, u.password_salt, u.role, u.email_verified, u.created_at, p.display_name, p.timezone FROM users u LEFT JOIN profiles p ON p.user_id = u.id WHERE u.email = ?"
    )
    .get(email) as Record<string, unknown> | undefined;
  if (!row) return null;

  const ok = verifyPassword(password, String(row.password_salt), String(row.password_hash));
  if (!ok) return null;

  return {
    id: String(row.id),
    email: String(row.email),
    role: row.role as UserRole,
    displayName: String(row.display_name ?? email.split("@")[0]),
    timezone: String(row.timezone ?? "UTC"),
    emailVerified: Boolean(row.email_verified),
    createdAt: String(row.created_at),
  };
}

export function createAuthSession(userId: string, userAgent = ""): { rawToken: string; expiresAt: string } {
  const db = getDb();
  const id = `ses-${crypto.randomUUID().slice(0, 8)}`;
  const { rawToken, tokenHash } = generateOpaqueToken(32);
  const now = new Date();
  const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  db.prepare(
    "INSERT INTO auth_sessions (id, user_id, token_hash, expires_at, revoked_at, user_agent, created_at) VALUES (?, ?, ?, ?, NULL, ?, ?)"
  ).run(id, userId, tokenHash, expires.toISOString(), userAgent.slice(0, 200), now.toISOString());

  return { rawToken, expiresAt: expires.toISOString() };
}

export function getAuthSessionUser(rawToken: string): AuthUserProfile | null {
  const db = getDb();
  const tokenHash = hashOpaqueToken(rawToken);
  const row = db
    .prepare(
      `SELECT s.expires_at, s.revoked_at, u.id, u.email, u.role, u.email_verified, u.created_at, p.display_name, p.timezone
       FROM auth_sessions s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN profiles p ON p.user_id = u.id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as Record<string, unknown> | undefined;
  if (!row || row.revoked_at) return null;
  if (new Date(String(row.expires_at)).getTime() <= Date.now()) return null;

  return {
    id: String(row.id),
    email: String(row.email),
    role: row.role as UserRole,
    displayName: String(row.display_name ?? "User"),
    timezone: String(row.timezone ?? "UTC"),
    emailVerified: Boolean(row.email_verified),
    createdAt: String(row.created_at),
  };
}

export function revokeAuthSession(rawToken: string): void {
  const db = getDb();
  const tokenHash = hashOpaqueToken(rawToken);
  db.prepare("UPDATE auth_sessions SET revoked_at = ? WHERE token_hash = ?").run(new Date().toISOString(), tokenHash);
}

export function issueAuthToken(emailRaw: string, kind: "magic_link" | "password_reset"): { rawToken: string; expiresAt: string } | null {
  const db = getDb();
  const email = emailRaw.trim().toLowerCase();
  const user = db.prepare("SELECT id FROM users WHERE email = ?").get(email) as { id: string } | undefined;
  if (!user) return null;

  const id = `tok-${crypto.randomUUID().slice(0, 8)}`;
  const { rawToken, tokenHash } = generateOpaqueToken(24);
  const now = new Date();
  const expires = new Date(now.getTime() + 15 * 60 * 1000); // 15 mins

  db.prepare(
    "INSERT INTO auth_tokens (id, user_id, token_hash, kind, expires_at, used_at, created_at) VALUES (?, ?, ?, ?, ?, NULL, ?)"
  ).run(id, user.id, tokenHash, kind, expires.toISOString(), now.toISOString());

  recordAuditLog(email, `auth.${kind}_issued`, "security", user.id);
  return { rawToken, expiresAt: expires.toISOString() };
}

export function consumeMagicLinkToken(rawToken: string): AuthUserProfile | null {
  const db = getDb();
  const tokenHash = hashOpaqueToken(rawToken);
  const row = db
    .prepare("SELECT id, user_id, expires_at, used_at FROM auth_tokens WHERE token_hash = ? AND kind = 'magic_link'")
    .get(tokenHash) as { id: string; user_id: string; expires_at: string; used_at: string | null } | undefined;
  if (!row || row.used_at || new Date(row.expires_at).getTime() <= Date.now()) return null;

  db.prepare("UPDATE auth_tokens SET used_at = ? WHERE id = ?").run(new Date().toISOString(), row.id);
  const u = db
    .prepare(
      "SELECT u.id, u.email, u.role, u.email_verified, u.created_at, p.display_name, p.timezone FROM users u LEFT JOIN profiles p ON p.user_id = u.id WHERE u.id = ?"
    )
    .get(row.user_id) as Record<string, unknown> | undefined;
  if (!u) return null;
  recordAuditLog(String(u.email), "auth.magic_link_used", "security", String(u.id));
  return {
    id: String(u.id),
    email: String(u.email),
    role: u.role as UserRole,
    displayName: String(u.display_name ?? "User"),
    timezone: String(u.timezone ?? "UTC"),
    emailVerified: Boolean(u.email_verified),
    createdAt: String(u.created_at),
  };
}

export function consumePasswordResetToken(rawToken: string, newPassword: string): boolean {
  const db = getDb();
  const tokenHash = hashOpaqueToken(rawToken);
  const row = db
    .prepare("SELECT id, user_id, expires_at, used_at FROM auth_tokens WHERE token_hash = ? AND kind = 'password_reset'")
    .get(tokenHash) as { id: string; user_id: string; expires_at: string; used_at: string | null } | undefined;
  if (!row || row.used_at || new Date(row.expires_at).getTime() <= Date.now()) return false;

  const { saltHex, hashHex } = hashPassword(newPassword);
  const now = new Date().toISOString();

  db.exec("BEGIN TRANSACTION;");
  try {
    db.prepare("UPDATE users SET password_hash = ?, password_salt = ?, updated_at = ? WHERE id = ?").run(
      hashHex,
      saltHex,
      now,
      row.user_id
    );
    db.prepare("UPDATE auth_tokens SET used_at = ? WHERE id = ?").run(now, row.id);
    db.prepare("UPDATE auth_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL").run(now, row.user_id);
    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }

  recordAuditLog(row.user_id, "auth.password_reset_completed", "security", row.user_id);
  return true;
}

export function listProjectMilestones(projectId?: string): ProjectMilestoneItem[] {
  const db = getDb();
  const rows = projectId
    ? (db.prepare("SELECT * FROM project_milestones WHERE project_id = ? ORDER BY created_at ASC").all(projectId) as Array<Record<string, unknown>>)
    : (db.prepare("SELECT * FROM project_milestones ORDER BY created_at ASC").all() as Array<Record<string, unknown>>);
  return rows.map((r) => ({
    id: String(r.id),
    projectId: String(r.project_id),
    title: String(r.title),
    dueDate: r.due_date ? String(r.due_date) : null,
    completed: Boolean(r.completed),
    createdAt: String(r.created_at),
  }));
}

export function createProjectMilestone(input: { projectId: string; title: string; dueDate?: string | null }): ProjectMilestoneItem {
  const db = getDb();
  const id = `mls-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  db.prepare("INSERT INTO project_milestones (id, project_id, title, due_date, completed, created_at) VALUES (?, ?, ?, ?, 0, ?)").run(
    id,
    input.projectId,
    input.title.trim(),
    input.dueDate ?? null,
    now
  );
  return {
    id,
    projectId: input.projectId,
    title: input.title.trim(),
    dueDate: input.dueDate ?? null,
    completed: false,
    createdAt: now,
  };
}

export function toggleProjectMilestone(id: string, completed: boolean): boolean {
  const db = getDb();
  const res = db.prepare("UPDATE project_milestones SET completed = ? WHERE id = ?").run(completed ? 1 : 0, id);
  return Number(res.changes) > 0;
}

export function listBookmarkFolders(): BookmarkFolderItem[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM bookmark_folders ORDER BY name ASC").all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    color: String(r.color ?? "#38BDF8"),
    createdAt: String(r.created_at),
  }));
}

export function createBookmarkFolder(name: string, color = "#38BDF8"): BookmarkFolderItem {
  const db = getDb();
  const id = `fld-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  db.prepare("INSERT INTO bookmark_folders (id, name, color, created_at) VALUES (?, ?, ?, ?)").run(id, name.trim(), color, now);
  return { id, name: name.trim(), color, createdAt: now };
}

export function listNotifications(): NotificationItem[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM notifications ORDER BY created_at DESC LIMIT 25").all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    message: String(r.message),
    category: r.category as NotificationItem["category"],
    readAt: r.read_at ? String(r.read_at) : null,
    createdAt: String(r.created_at),
  }));
}

export function markNotificationRead(id: string): boolean {
  const db = getDb();
  const res = db.prepare("UPDATE notifications SET read_at = ? WHERE id = ?").run(new Date().toISOString(), id);
  return Number(res.changes) > 0;
}

export function countRegisteredUsers(): number {
  const db = getDb();
  const row = db.prepare("SELECT COUNT(*) as cnt FROM users").get() as { cnt: number };
  return row.cnt;
}

/**
 * Deletes an authenticated user account and associated personal data (Check 12.3).
 */
export function deleteAccountAndData(userId: string): boolean {
  const db = getDb();
  const userRow = db.prepare("SELECT id, email FROM users WHERE id = ?").get(userId) as
    | { id: string; email: string }
    | undefined;
  if (!userRow) return false;

  const ownerKey = `user:${userRow.id}`;
  const maskedEmail = `${userRow.email.slice(0, 2)}***@${userRow.email.split("@")[1] ?? "user"}`;

  db.exec("BEGIN TRANSACTION;");
  try {
    db.prepare("DELETE FROM ai_messages WHERE owner_key = ?").run(ownerKey);
    db.prepare("DELETE FROM ai_conversations WHERE owner_key = ?").run(ownerKey);
    db.prepare("DELETE FROM ai_memories WHERE owner_key = ?").run(ownerKey);
    db.prepare("DELETE FROM ai_preferences WHERE owner_key = ?").run(ownerKey);
    db.prepare("DELETE FROM ai_usage_logs WHERE owner_key = ?").run(ownerKey);
    db.prepare("DELETE FROM auth_tokens WHERE user_id = ?").run(userRow.id);
    db.prepare("DELETE FROM users WHERE id = ?").run(userRow.id);
    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }

  recordAuditLog(maskedEmail, "auth.account_deleted", "security", userRow.id, "Account & AI data purged");
  return true;
}

// Persistent SQLite-backed Rate Limits & Auth Lockouts (survives restarts — Check 6.1)
export function consumeDbRateLimit(
  bucketKey: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const db = getDb();
  const now = Date.now();
  const row = db
    .prepare("SELECT count, reset_at FROM rate_limits WHERE bucket_key = ?")
    .get(bucketKey) as { count: number; reset_at: number } | undefined;

  if (!row || now > row.reset_at) {
    const resetAt = now + windowMs;
    db.prepare(
      "INSERT INTO rate_limits (bucket_key, count, reset_at) VALUES (?, 1, ?) ON CONFLICT(bucket_key) DO UPDATE SET count = 1, reset_at = excluded.reset_at"
    ).run(bucketKey, resetAt);
    if (Math.random() < 0.02) {
      db.prepare("DELETE FROM rate_limits WHERE reset_at < ?").run(now);
    }
    return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterSec: Math.ceil(windowMs / 1000) };
  }

  const nextCount = row.count + 1;
  db.prepare("UPDATE rate_limits SET count = ? WHERE bucket_key = ?").run(nextCount, bucketKey);
  if (nextCount > limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((row.reset_at - now) / 1000)),
    };
  }
  return {
    allowed: true,
    remaining: Math.max(0, limit - nextCount),
    retryAfterSec: Math.max(1, Math.ceil((row.reset_at - now) / 1000)),
  };
}

export function checkDbLockout(scope: string): { locked: boolean; retryAfterSec: number } {
  const db = getDb();
  const row = db.prepare("SELECT locked_until FROM auth_lockouts WHERE scope = ?").get(scope) as
    | { locked_until: number }
    | undefined;
  if (!row) return { locked: false, retryAfterSec: 0 };
  if (row.locked_until > Date.now()) {
    return { locked: true, retryAfterSec: Math.ceil((row.locked_until - Date.now()) / 1000) };
  }
  return { locked: false, retryAfterSec: 0 };
}

export function recordDbFailure(
  scope: string,
  maxFailures = 5,
  lockoutMs = 60_000
): { locked: boolean; failures: number; retryAfterSec: number } {
  const db = getDb();
  const prev = db.prepare("SELECT failures FROM auth_lockouts WHERE scope = ?").get(scope) as
    | { failures: number }
    | undefined;
  const failures = (prev?.failures ?? 0) + 1;
  const locked = failures >= maxFailures;
  const lockedUntil = locked ? Date.now() + lockoutMs : 0;

  db.prepare(
    "INSERT INTO auth_lockouts (scope, failures, locked_until) VALUES (?, ?, ?) ON CONFLICT(scope) DO UPDATE SET failures = excluded.failures, locked_until = excluded.locked_until"
  ).run(scope, failures, lockedUntil);

  return {
    locked,
    failures,
    retryAfterSec: locked ? Math.ceil(lockoutMs / 1000) : 0,
  };
}

export function clearDbFailures(scope: string): void {
  const db = getDb();
  db.prepare("DELETE FROM auth_lockouts WHERE scope = ?").run(scope);
}

/**
 * Progressive exponential lockout after exceeding maxFreeAttempts (default 3):
 * - Attempts 1..3: no lockout (returns remaining free attempts)
 * - Attempt 4 (>3 wrong tries): 30s
 * - Attempt 5: 60s (1m)
 * - Attempt 6: 120s (2m)
 * - Attempt 7: 240s (4m)
 * - After 7 attempts (Attempt 8+): 24 hours (86400s) lockout.
 */
export function recordProgressiveDbLockout(
  scope: string,
  maxFreeAttempts = 3,
  baseLockoutSec = 30,
  dailyLockThreshold = 7,
  dailyLockoutSec = 86_400
): { locked: boolean; failures: number; retryAfterSec: number; remainingBeforeLock: number } {
  const db = getDb();
  const prev = db.prepare("SELECT failures FROM auth_lockouts WHERE scope = ?").get(scope) as
    | { failures: number }
    | undefined;
  const failures = (prev?.failures ?? 0) + 1;

  if (failures <= maxFreeAttempts) {
    db.prepare(
      "INSERT INTO auth_lockouts (scope, failures, locked_until) VALUES (?, ?, 0) ON CONFLICT(scope) DO UPDATE SET failures = excluded.failures, locked_until = 0"
    ).run(scope, failures);
    return {
      locked: false,
      failures,
      retryAfterSec: 0,
      remainingBeforeLock: maxFreeAttempts - failures,
    };
  }

  const retryAfterSec =
    failures > dailyLockThreshold
      ? dailyLockoutSec
      : baseLockoutSec * Math.pow(2, failures - (maxFreeAttempts + 1));
  const lockedUntil = Date.now() + retryAfterSec * 1000;

  db.prepare(
    "INSERT INTO auth_lockouts (scope, failures, locked_until) VALUES (?, ?, ?) ON CONFLICT(scope) DO UPDATE SET failures = excluded.failures, locked_until = excluded.locked_until"
  ).run(scope, failures, lockedUntil);

  return {
    locked: true,
    failures,
    retryAfterSec,
    remainingBeforeLock: 0,
  };
}

// ==========================================
// DAILY BLOGS PERSISTENCE & VIEW COUNTER
// ==========================================

export interface BlogPostItem {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  postedBy: string;
  views: number;
  createdAt: string;
  updatedAt: string;
}

function mapBlogRow(row: Record<string, unknown>): BlogPostItem {
  return {
    id: String(row.id),
    title: String(row.title),
    description: String(row.description),
    imageUrl: String(row.image_url ?? ""),
    postedBy: String(row.posted_by ?? "Ansh"),
    views: Number(row.views ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function listBlogs(): BlogPostItem[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM blogs ORDER BY created_at DESC")
    .all() as Record<string, unknown>[];
  return rows.map(mapBlogRow);
}

export function getBlogById(id: string): BlogPostItem | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM blogs WHERE id = ?").get(id) as Record<string, unknown> | undefined;
  return row ? mapBlogRow(row) : null;
}

export function createBlog(input: {
  title: string;
  description: string;
  imageUrl?: string;
  postedBy?: string;
}): BlogPostItem {
  const db = getDb();
  const now = new Date().toISOString();
  const id = `blog-${crypto.randomBytes(5).toString("hex")}`;
  const title = input.title.trim().slice(0, 180);
  const description = input.description.trim().slice(0, 12_000);
  const imageUrl = (input.imageUrl ?? "").trim().slice(0, 4_000_000);
  const postedBy = (input.postedBy?.trim() || "Ansh").slice(0, 80);

  db.prepare(
    `INSERT INTO blogs (id, title, description, image_url, posted_by, views, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 0, ?, ?)`
  ).run(id, title, description, imageUrl, postedBy, now, now);

  return getBlogById(id)!;
}

export function incrementBlogViews(id: string): BlogPostItem | null {
  const db = getDb();
  db.prepare("UPDATE blogs SET views = views + 1 WHERE id = ?").run(id);
  return getBlogById(id);
}

export function deleteBlog(id: string): boolean {
  const db = getDb();
  const res = db.prepare("DELETE FROM blogs WHERE id = ?").run(id);
  return Number(res.changes) > 0;
}

// --- Public Site OTP Auth (Google / Apple / Mobile + Persistent Until Manual Logout) ---

export type SiteAuthProvider = "google" | "apple" | "mobile";

export interface SiteUserProfile {
  id: string;
  provider: SiteAuthProvider;
  identifier: string;
  displayName: string;
  createdAt: string;
}

function normalizeSiteIdentifier(provider: SiteAuthProvider, raw: string): string {
  const trimmed = raw.trim();
  if (provider === "mobile") {
    return trimmed.replace(/[\s\-()]/g, "");
  }
  return trimmed.toLowerCase();
}

function mapSiteUser(row: Record<string, unknown>): SiteUserProfile {
  return {
    id: String(row.id),
    provider: row.provider as SiteAuthProvider,
    identifier: String(row.identifier),
    displayName: String(row.display_name),
    createdAt: String(row.created_at),
  };
}

export function findSiteUser(provider: SiteAuthProvider, rawIdentifier: string): (SiteUserProfile & { passwordHash: string }) | null {
  const db = getDb();
  const identifier = normalizeSiteIdentifier(provider, rawIdentifier);
  const row = db
    .prepare("SELECT * FROM site_users WHERE identifier = ?")
    .get(identifier) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    ...mapSiteUser(row),
    passwordHash: String(row.password_hash),
  };
}

export function createSiteOtp(input: {
  provider: SiteAuthProvider;
  identifier: string;
  purpose: "login" | "signup";
}): { otpCode: string; expiresAt: string; normalizedIdentifier: string } {
  const db = getDb();
  const normalizedIdentifier = normalizeSiteIdentifier(input.provider, input.identifier);
  const otpCode = String(crypto.randomInt(100_000, 1_000_000));
  const codeHash = hashOpaqueToken(`${normalizedIdentifier}:${input.purpose}:${otpCode}`);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 10 * 60_000).toISOString();
  const id = `otp-${crypto.randomBytes(6).toString("hex")}`;

  db.prepare(
    `INSERT INTO site_otp_codes (id, provider, identifier, purpose, code_hash, expires_at, consumed_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, NULL, ?)`
  ).run(id, input.provider, normalizedIdentifier, input.purpose, codeHash, expiresAt, now.toISOString());

  return { otpCode, expiresAt, normalizedIdentifier };
}

export function verifyAndConsumeSiteOtp(input: {
  provider: SiteAuthProvider;
  identifier: string;
  purpose: "login" | "signup";
  otpCode: string;
}): boolean {
  const db = getDb();
  const normalizedIdentifier = normalizeSiteIdentifier(input.provider, input.identifier);
  const cleanCode = input.otpCode.trim();
  if (!/^\d{6}$/.test(cleanCode)) return false;

  const row = db
    .prepare(
      `SELECT id, code_hash, expires_at, consumed_at
       FROM site_otp_codes
       WHERE identifier = ? AND purpose = ? AND consumed_at IS NULL
       ORDER BY created_at DESC LIMIT 1`
    )
    .get(normalizedIdentifier, input.purpose) as
    | { id: string; code_hash: string; expires_at: string; consumed_at: string | null }
    | undefined;

  if (!row) return false;
  if (Date.parse(row.expires_at) <= Date.now()) return false;

  const expectedHash = hashOpaqueToken(`${normalizedIdentifier}:${input.purpose}:${cleanCode}`);
  const a = Buffer.from(row.code_hash, "utf8");
  const b = Buffer.from(expectedHash, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  db.prepare("UPDATE site_otp_codes SET consumed_at = ? WHERE id = ?").run(new Date().toISOString(), row.id);
  return true;
}

export function createSiteUser(input: {
  provider: SiteAuthProvider;
  identifier: string;
  displayName: string;
  password: string;
}): SiteUserProfile {
  const db = getDb();
  const identifier = normalizeSiteIdentifier(input.provider, input.identifier);
  const now = new Date().toISOString();
  const id = `susr-${crypto.randomBytes(6).toString("hex")}`;
  const displayName = (input.displayName.trim() || identifier.split("@")[0] || "AKI Member").slice(0, 80);
  const { saltHex, hashHex } = hashPassword(input.password);
  const passwordHash = `${saltHex}:${hashHex}`;

  db.prepare(
    `INSERT INTO site_users (id, provider, identifier, display_name, password_hash, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(id, input.provider, identifier, displayName, passwordHash, now);

  return { id, provider: input.provider, identifier, displayName, createdAt: now };
}

export function verifySiteUserPassword(provider: SiteAuthProvider, identifier: string, password: string): SiteUserProfile | null {
  const user = findSiteUser(provider, identifier);
  if (!user) return null;
  const [saltHex, expectedHashHex] = user.passwordHash.split(":");
  if (!saltHex || !expectedHashHex) return null;
  if (!verifyPassword(password, saltHex, expectedHashHex)) return null;
  return {
    id: user.id,
    provider: user.provider,
    identifier: user.identifier,
    displayName: user.displayName,
    createdAt: user.createdAt,
  };
}

export function createPersistentSiteSession(userId: string): { token: string } {
  const db = getDb();
  const { rawToken, tokenHash } = generateOpaqueToken(32);
  const id = `sses-${crypto.randomBytes(6).toString("hex")}`;
  db.prepare(
    `INSERT INTO site_sessions (id, user_id, token_hash, created_at, revoked_at)
     VALUES (?, ?, ?, ?, NULL)`
  ).run(id, userId, tokenHash, new Date().toISOString());
  return { token: rawToken };
}

export function getSiteSessionUser(token: string | undefined | null): SiteUserProfile | null {
  if (!token) return null;
  const db = getDb();
  const tokenHash = hashOpaqueToken(token);
  const row = db
    .prepare(
      `SELECT u.*
       FROM site_sessions s
       JOIN site_users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.revoked_at IS NULL
       LIMIT 1`
    )
    .get(tokenHash) as Record<string, unknown> | undefined;
  return row ? mapSiteUser(row) : null;
}

export function revokeSiteSession(token: string | undefined | null): void {
  if (!token) return;
  const db = getDb();
  const tokenHash = hashOpaqueToken(token);
  db.prepare("UPDATE site_sessions SET revoked_at = ? WHERE token_hash = ?").run(new Date().toISOString(), tokenHash);
}
