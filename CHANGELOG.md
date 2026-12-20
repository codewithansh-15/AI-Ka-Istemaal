# CHANGELOG.md — AI Ka Istemaal (AKI)

## [2.2.0] — 2026-12-16
### Security, SEO & Resilience Hardening
- **Technical SEO & Metadata**: Added `src/app/robots.ts` (`Disallow: /workspace/`, `/api/`), `src/app/sitemap.ts`, OpenGraph & Twitter cards + canonical URLs in `layout.tsx`, `noindex, nofollow` on private `workspace/layout.tsx`, and `SoftwareApplication` JSON-LD on `src/app/page.tsx`.
- **Error & 404 Boundaries**: Added branded custom `src/app/not-found.tsx`, `src/app/error.tsx`, and `src/app/global-error.tsx` recovery UIs.
- **API & Auth Security**: Fixed hardcoded `&& false` bug in `attachSessionCookie` (`src/lib/auth.ts`) so HTTPS requests enforce `Secure` automatically; added SSRF guard (`validateExternalFetchUrl`) blocking cloud metadata and private/loopback subnets; enforced `verifySameOrigin`, `checkRateLimit`, and field-whitelist helpers across `/api/tasks`, `/api/goals`, `/api/focus`, `/api/settings`, and `/api/import`.
- **QA Coverage**: Added Vitest security/validation tests in `tests/unit/aki-db-vault.test.ts`, expanded `scripts/verify-live.mjs` with SEO/404/CSRF checks, and added `test:live` & `test:perf` npm scripts.

## [2.1.0] — 2026-12-16
### Changed & Upgraded
- **Brand & Dual-Theme System**: Aligned the entire UI around AKI's official metallic-purple crest (`/brand/aki-official-logo.png`), Logo Purple (`#A855F7`, `#7C3AED`, `#C084FC`), and Warm Beige (`#E6D3B8`, `#F5EFE6`, `#FAF5EE`) across both Obsidian Dark and Warm Beige light (`html.theme-ice`) modes.
- **Collectible 3D Trading Cards (`TradingCard3D`)**: Implemented dual-face 3D flip collectible cards with metallic foil stage and telemetry back stats across the 7 curated categories (*Softwares*, *Web Apps*, *Websites*, *Editing*, *Games*, *Social Media*, *Courses*) and `ResourceCard` grid view.
- **3D Scene & Companion**: Replaced heavy geometry with a restrained low-opacity GLSL specular wave terrain, lit obsidian monoliths, and starlight (`LandingScene3D`), plus fixed `AkiCompanion` shoulder-anchored `"Hii!"` hover wave with DOM-ref animations.
- **System-Wide Module & Command Palette Polish**: Expanded `CommandPalette` (`Ctrl+K`) with every workspace route, upgraded `CoursesView`, `GamesView`, and `GoalsView` to `Interactive3DCard`, added animated SVG telemetry charts in `AnalyticsHub`, and unified semantic design tokens across `ProjectsView`, `CalendarView`, `SocialVaultView`, `TasksView`, `EngineeringMatrixHub`, `SettingsBrandStudio`, `AuthAccountView`, `ResourceModal`, and `overlays`.
- **Performance**: Added `optimizePackageImports`, deferred dynamic 3D canvas mounting, `/workspace/loading.tsx` skeleton state, and verified LCP/CLS/bundle metrics via `scripts/verify-perf.mjs`.

## [2.0.0] — 2026-12-15
### Added
- Full technical, security, and performance audits (`TECHNICAL_AUDIT.md`, `SECURITY_AUDIT.md`, `PERFORMANCE_AUDIT.md`, `ARCHITECTURE.md`).
- Normalized PostgreSQL + Supabase RLS migration (`supabase/migrations/001_aki_postgres_rls.sql`).
- SQLite migration `004_auth_profiles_notifications_folders` (`users`, `profiles`, `auth_sessions`, `auth_tokens`, `project_milestones`, `bookmark_folders`, `notifications`, `user_integrations`).
- Salted `scrypt` authentication, signed `HttpOnly` session cookies, magic-link & password-reset token flows (`/api/auth` + `/workspace/account`).
- Zod schema validation (`src/lib/schemas.ts`) and live OpenAPI 3.1 JSON spec (`GET /api/openapi`).
- Project milestones inside `ProjectsView` and Lenis smooth scrolling on LandingPage.
- DevOps artifacts: `Dockerfile`, `.dockerignore`, `.env.example`, `.github/workflows/ci.yml`, and complete documentation suite.

## [1.2.0] — 2026-12-15
- Redesigned website layout with cool Arctic Cyan / Cobalt / Glacier Mint palette, Ice Light mode toggle, dedicated 14-route App Router workspace, Calendar module, local AI Command Engine (`/api/ai/command`), GSAP + Three.js + Motion animations, and cursor-tracking full-body companion.

## [1.1.0] — 2026-12-15
- Added security headers, rate limiting, brute-force lockout, salted API keys, soft-delete Trash recovery, audit logs, disk backups, and Engineering Readiness Matrix.

## [1.0.0] — 2026-12-15
- Initial release of AI Ka Istemaal (AKI) with custom A+K+I monogram assets, SQLite persistence, and AES-256-GCM personal vault.
