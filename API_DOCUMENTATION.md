# API_DOCUMENTATION.md — AI Ka Istemaal (AKI)

Machine-readable OpenAPI 3.1 specification is served live at `GET /api/openapi`.

## Security & Headers
All responses include `X-API-Version: 1.1.0`, `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security`. Mutating endpoints enforce `verifySameOrigin` CSRF validation, sliding-window rate limits (`429 Retry-After`), and Zod schema validation.

| Endpoint | Methods | Purpose | Rate Limit |
|---|---|---|---|
| `/api/health` | `GET` | Liveness, schema version, RSS memory, circuit breaker | Unthrottled |
| `/api/openapi` | `GET` | Live OpenAPI 3.1.0 JSON specification | Unthrottled |
| `/api/auth` | `GET`, `POST` | Salted `scrypt` register/login/logout, signed `HttpOnly` cookie, magic-link & password-reset tokens | 30 req/min |
| `/api/resources` | `GET`, `POST` | List or create validated resources (`Idempotency-Key` supported) | 120R / 60W per min |
| `/api/resources/[id]` | `GET`, `PATCH`, `DELETE` | Fetch, allowlisted update (anti-mass-assignment), soft-delete (`?hard=true` purge) | 60 req/min |
| `/api/resources/[id]/launch` | `POST` | Atomic launch count increment + safe URI / verified directory opener | 90 req/min |
| `/api/tasks` | `GET`, `POST`, `PATCH`, `DELETE` | Task CRUD & completion tracking | Standard |
| `/api/goals` | `GET`, `POST`, `PATCH`, `DELETE` | Goal milestones & progress updates | Standard |
| `/api/calendar` | `GET`, `POST`, `PATCH`, `DELETE` | Zod-validated calendar events CRUD | 90 req/min |
| `/api/focus` | `GET`, `POST` | Log & list deep-work/pomodoro focus sessions | Standard |
| `/api/vault` | `GET`, `POST`, `DELETE` | AES-256-GCM vault init, unlock (5-attempt lockout), lock, passphrase rotation, secret CRUD | 60R / 30W per min |
| `/api/security` | `GET`, `POST` | Audit logs, salted API keys, feature flags, Trash restore/purge, disk backups | 90R / 45W per min |
| `/api/workspace-extras` | `GET`, `POST` | Project milestones, bookmark folders, and notifications | Standard |
| `/api/ai/command` | `POST` | Local natural-language intent parser & semantic workspace recommendations | 60 req/min |
| `/api/analytics` | `GET` | Live SQLite usage telemetry & 7-day rolling focus metrics | Standard |
| `/api/export` & `/api/import` | `GET`, `POST` | Portable JSON workspace snapshot export & validated merge | Standard |
