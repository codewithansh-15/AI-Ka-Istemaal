import { NextResponse } from "next/server";
import { getDb, getSchemaVersion, listDiskBackups } from "@/lib/db";
import { getCircuitState } from "@/lib/resilience";

export async function GET() {
  try {
    const db = getDb();
    const row = db.prepare("SELECT 1 as ok").get() as { ok: number };
    const mem = process.memoryUsage();
    return NextResponse.json({
      ok: row.ok === 1,
      service: "aki-command-os",
      version: "1.1.0",
      schemaVersion: getSchemaVersion(),
      uptimeSeconds: Math.round(process.uptime()),
      memoryRssMb: Math.round((mem.rss / 1024 / 1024) * 10) / 10,
      backupsCount: listDiskBackups().length,
      circuitBreaker: getCircuitState(),
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Database health check failed" },
      { status: 500 }
    );
  }
}
