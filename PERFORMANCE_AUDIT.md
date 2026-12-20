# PERFORMANCE_AUDIT.md — AI Ka Istemaal (AKI)

**Audit Date:** 2026-12-15

---

## Observed Measurements (v1.2.0 Production Build)
- **TypeScript Compile (`tsc --noEmit`)**: ~1.2s–4.0s, 0 errors.
- **Next.js Production Build (`next build`)**: ~13s–32s total; 31 routes compiled cleanly.
- **Runtime Memory (`GET /api/health` under `next start`)**: ~88.5 MB – 95.9 MB RSS.
- **Unit Test Execution (`vitest run`)**: ~0.8s – 1.4s.

---

## Performance Architecture & Budgets

| Metric / Budget | Target | Implementation |
|---|---|---|
| **Database Latency** | < 5ms local read | SQLite WAL mode (`PRAGMA journal_mode = WAL`), singleton connection (`globalThis.__akiDb`), indexed `domain`, `is_pinned`, `deleted_at`, `event_date`, `created_at`. |
| **Fonts & External Blocking** | 0ms external font blocking | 100% self-hosted `Inter Variable`, `Space Grotesk Variable`, and `Geist Mono` bundled locally. |
| **WebGL / 3D Rendering** | <= 60fps, low GPU | `LandingScene3D.tsx` uses `powerPreference: 'low-power'`, caps `devicePixelRatio` at `1.75`, honors `prefers-reduced-motion`, and disposes geometries/materials/RAF/ResizeObserver on unmount. |
| **Client Bundle Discipline** | Minimal heavy libs | Zero heavy charting libraries (`AnalyticsHub` uses lightweight inline SVG charts); `WorkspaceShell` shares one context across routes. |
| **API Resilience** | Bounded wait & retries | `fetchWithResilience` enforces `8s` `AbortController` timeouts, bounded exponential backoff (`200ms * 2^attempt`), and circuit breaker protection. |
| **Static Assets** | Crisp & lightweight | Pre-rendered SVG + optimized PNG brand icons (`16px`–`512px`) generated via `@resvg/resvg-js`. |

---

## Scaling Analysis (Vertical vs. Horizontal)
- **Current Single-User / Local HQ**: Vertical scaling + SQLite WAL handles thousands of concurrent reads and instant local queries with zero network hops ($0 hosting cost).
- **Multi-Tenant Commercial SaaS**: Horizontal stateless Next.js functions on Vercel backed by Supabase PostgreSQL + PgBouncer connection pooling (`supabase/migrations/001_aki_postgres_rls.sql`), adding read replicas only if analytics/search read traffic exceeds primary DB CPU budgets.
