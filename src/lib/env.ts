import crypto from "node:crypto";
import path from "node:path";

declare global {
  var __akiRuntimeSessionSecret: string | undefined;
}

export interface AkiEnvConfig {
  nodeEnv: string;
  dbPath: string;
  sessionSecret: string;
  supabaseConfigured: boolean;
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
}

export function getEnvConfig(): AkiEnvConfig {
  const nodeEnv = process.env.NODE_ENV ?? "development";
  const dbPath = process.env.AKI_DB_PATH || path.join(process.cwd(), "data", "aki.db");

  let sessionSecret = process.env.AKI_SESSION_SECRET ?? "";
  if (!sessionSecret) {
    if (!globalThis.__akiRuntimeSessionSecret) {
      globalThis.__akiRuntimeSessionSecret = crypto.randomBytes(32).toString("hex");
    }
    sessionSecret = globalThis.__akiRuntimeSessionSecret;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? null;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? null;
  const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

  return {
    nodeEnv,
    dbPath,
    sessionSecret,
    supabaseConfigured,
    supabaseUrl,
    supabaseAnonKey,
  };
}
