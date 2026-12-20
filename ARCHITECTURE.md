# ARCHITECTURE.md — AI Ka Istemaal (AKI)

## Layered System Design

```
┌───────────────────────────────────────────────────────────────────┐
│ Presentation Layer (Next.js App Router + React 19 + Tailwind v4)  │
│  • Landing Experience: / (GSAP + Lenis + Three.js + AkiCompanion) │
│  • Workspace Routes: /workspace/* (apps, websites, projects,      │
│    games, courses, social, bookmarks, tasks, calendar, goals,     │
│    analytics, security, settings, auth)                           │
│  • Design System: src/components/ui/* + globals.css tokens        │
├───────────────────────────────────────────────────────────────────┤
│ Application & State Layer                                         │
│  • WorkspaceProvider (src/components/WorkspaceContext.tsx)        │
│  • Resilient Client Fetch (src/lib/resilience.ts)                 │
├───────────────────────────────────────────────────────────────────┤
│ Validation, Auth & Security Boundary                              │
│  • Zod Schemas (src/lib/schemas.ts) + Sanitizers (validation.ts)  │
│  • Auth & Session Cookies (src/lib/auth.ts)                       │
│  • Rate Limiter, Lockout, CSRF, Salted API Keys (security.ts)     │
│  • AES-256-GCM + scrypt Vault Crypto (src/lib/crypto.ts)          │
├───────────────────────────────────────────────────────────────────┤
│ Business Logic & Data Access Layer                                │
│  • Repository & Migrations (src/lib/db.ts — node:sqlite WAL)      │
│  • Local AI Intent Engine (src/app/api/ai/command/route.ts)       │
│  • Structured JSON Logger & Audit Trail (src/lib/logger.ts)       │
│  • Optional Cloud Adapter Blueprint (supabase/migrations/*.sql)   │
└───────────────────────────────────────────────────────────────────┘
```

## Key Architectural Decisions
1. **Local-First Durability + Cloud Blueprint**: AKI runs immediately with zero external dependencies using Node's built-in `node:sqlite` (`data/aki.db` in WAL mode), while shipping a complete normalized PostgreSQL + Supabase RLS migration for multi-tenant cloud deployment.
2. **Strict Server-Side Boundaries**: All mutations run through `Zod` schema validation, `verifySameOrigin` CSRF checks, sliding-window rate limits, and parameterized SQLite queries.
3. **Zero-Leak Secret Isolation**: Vault entries are encrypted at rest with AES-256-GCM; API keys and user passwords are stored only as salted cryptographic hashes (`scrypt` / `SHA-256`).
4. **Separation of Concerns**: Landing page (`/`), workspace shell (`/workspace/*`), reusable UI primitives (`src/components/ui/`), security/crypto (`src/lib/security.ts`, `crypto.ts`, `auth.ts`), and persistence (`src/lib/db.ts`) are cleanly decoupled.
