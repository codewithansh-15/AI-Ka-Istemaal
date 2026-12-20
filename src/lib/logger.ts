import crypto from "node:crypto";

export type LogLevel = "info" | "warn" | "error" | "security";

export interface StructuredLogEntry {
  timestamp: string;
  level: LogLevel;
  traceId: string;
  event: string;
  details?: Record<string, unknown>;
}

declare global {
  var __akiLogBuffer: StructuredLogEntry[] | undefined;
}

function getBuffer(): StructuredLogEntry[] {
  if (!globalThis.__akiLogBuffer) {
    globalThis.__akiLogBuffer = [];
  }
  return globalThis.__akiLogBuffer;
}

export function logStructured(
  level: LogLevel,
  event: string,
  details?: Record<string, unknown>,
  traceId?: string
): StructuredLogEntry {
  const entry: StructuredLogEntry = {
    timestamp: new Date().toISOString(),
    level,
    traceId: traceId ?? crypto.randomUUID().slice(0, 8),
    event,
    details,
  };

  const buf = getBuffer();
  buf.unshift(entry);
  if (buf.length > 100) buf.length = 100;

  if (process.env.NODE_ENV !== "test") {
    console.log(JSON.stringify(entry));
  }
  return entry;
}

export function getRecentStructuredLogs(limit = 30): StructuredLogEntry[] {
  return getBuffer().slice(0, limit);
}
