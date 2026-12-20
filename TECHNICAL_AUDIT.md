# TECHNICAL_AUDIT.md — AI Ka Istemaal (AKI)

**Audit Date:** 2026-12-15  
**Audited Version:** `1.2.0` -> Target `2.0.0`  
**Scope:** Complete inspection of `src/app`, `src/components`, `src/lib`, `tests`, `scripts`, `public/brand`, and `package.json`.

---

## Executive Summary
AI Ka Istemaal (AKI) already has a solid local-first full-stack foundation (Next.js 16 App Router, React 19, TypeScript strict mode, built-in `node:sqlite` WAL database, AES-256-GCM personal vault, 14 dedicated workspace routes, GSAP + Motion + Three.js, and 6 passing unit tests). However, auditing the codebase against commercial SaaS engineering standards identified concrete architectural, validation, authentication, normalization, and DevOps gaps that are addressed systematically in Phases 2–6.

---

## Findings by Severity

### Critical
1. **No User Authentication / Session Cookie Lifecycle**: While the Encrypted Vault (`vault_config`) and API Keys (`api_keys`) exist, there is no user account registration, login/logout, signed `HttpOnly` session cookie, password reset, or magic-link flow.
   - *Fix*: Implement `auth_users`, `auth_sessions`, and `auth_tokens` in SQLite (migration `004`) with salted `scrypt` password hashing, HMAC-signed `HttpOnly` cookies, magic-link/reset single-use expiring tokens, and RBAC (`owner | member | viewer`).
2. **Missing Cloud PostgreSQL + Row-Level Security (RLS) Deployment Artifacts**: The local app runs on SQLite, but commercial Vercel/Supabase deployment requires normalized Postgres DDL with `auth.uid()` RLS policies.
   - *Fix*: Ship versioned `supabase/migrations/001_aki_postgres_rls.sql` covering all 19 normalized entities, foreign keys, check constraints, indexes, and RLS policies, alongside `.env.example` and startup env validation.

### High
3. **Ad-Hoc Input Validation Instead of Schema Validation**: `src/lib/validation.ts` performs manual helper checks rather than declarative `Zod` schemas across every API route.
   - *Fix*: Introduce `src/lib/schemas.ts` powered by `zod` and enforce strict schema parsing on all `/api/*` endpoints.
4. **Incomplete Relational Entities**: Missing `profiles`, `project_milestones`, `bookmark_folders`, `notifications`, and `user_integrations` tables requested for commercial completeness.
   - *Fix*: Add them in migration `004_auth_profiles_notifications_folders` and expose APIs + UI controls.
5. **No Machine-Readable OpenAPI Specification**: APIs are documented only as static UI text inside `EngineeringMatrixHub.tsx`.
   - *Fix*: Add `GET /api/openapi` serving a live OpenAPI 3.1 JSON spec and `API_DOCUMENTATION.md`.

### Medium
6. **Monolithic Data Layer (`src/lib/db.ts`)**: `src/lib/db.ts` exceeds 1,900 lines mixing schema DDL, migrations, seeding, resource CRUD, vault crypto, audit logs, and analytics.
   - *Fix*: Keep backward-compatible exports in `db.ts` while separating auth/session services (`src/lib/auth.ts`), Zod schemas (`src/lib/schemas.ts`), and environment config validation (`src/lib/env.ts`).
7. **Missing DevOps & CI/CD Pipeline Files**: No `Dockerfile`, `.github/workflows/ci.yml`, or formal runbooks (`DEPLOYMENT.md`, `DISASTER_RECOVERY.md`, `CHANGELOG.md`).
   - *Fix*: Add reproducible Docker config, GitHub Actions CI pipeline (`typecheck`, `test`, `audit`, `build`), and complete operational docs.
8. **Missing Smooth Scroll Integration (`Lenis`)**: `LandingPage.tsx` uses GSAP + Motion + Three.js without `lenis` smooth scrolling.
   - *Fix*: Integrate `lenis` cleanly with `prefers-reduced-motion` guard.

### Low
9. **Duplicate Tag/Card Markup in Some Views**: Minor repetition in status badges across `ProjectsView` and `TasksView`.
   - *Status*: Acceptable via shared `Badge` / `Card` primitives; continue consolidating where beneficial.
10. **Test Coverage Depth**: Existing `tests/unit/aki-db-vault.test.ts` has 6 tests; needs dedicated Auth, RBAC/IDOR, Zod validation, Milestones/Folders/Notifications, and OpenAPI coverage.
    - *Fix*: Expand Vitest suite and `scripts/verify-live.mjs` E2E verification.
