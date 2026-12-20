# SECURITY_AUDIT.md — AI Ka Istemaal (AKI)

**Audit Date:** 2026-12-15  
**Security Posture:** Local-first Single-Node Hardened + Production Supabase RLS Blueprint

---

## Threat Model & Controls Matrix

| Control Area | Severity | Current Status | Implementation Details |
|---|---|---|---|
| **Encryption at Rest (Vault)** | Critical | Implemented | AES-256-GCM (`src/lib/crypto.ts`) with random 96-bit IV, GCM authTag, and `scrypt` KDF (`N=16384`, 16-byte random salt). Supports full transactional passphrase rotation (`rotateVaultPassphrase`). |
| **Password Hashing & Salting** | Critical | Implementing (Phase 2) | `crypto.scryptSync` with 16-byte per-user random salt and `crypto.timingSafeEqual` verification (`src/lib/auth.ts`). |
| **Session Cookies** | Critical | Implementing (Phase 2) | `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` (in HTTPS/production), HMAC-SHA256 signed session tokens backed by revocable `auth_sessions` rows. |
| **API Key Protection** | High | Implemented | `aki_live_...` keys stored exclusively as salted SHA-256 hashes (`api_keys` table) with prefix display, rotation, and revocation. |
| **SQL Injection** | Critical | Implemented | 100% parameterized prepared statements (`db.prepare(...).run/get/all`) via `node:sqlite`. Zero string concatenation of user input into SQL. |
| **XSS & CSP** | High | Implemented | React escaping + control-char stripping + `Content-Security-Policy` in `next.config.ts`. |
| **Clickjacking** | Medium | Implemented | `X-Frame-Options: DENY` + CSP `frame-ancestors 'none'`. |
| **CSRF Protection** | High | Implemented | `verifySameOrigin` Origin/Host verification on mutating routes + `SameSite=Lax` cookies. |
| **Mass Assignment** | High | Implemented | Strict `Zod` schemas + field allowlisting (`pickAllowedResourcePatch`) rejecting unknown properties. |
| **Path Traversal & Command Injection** | Critical | Implemented | `validateLocalPath` rejects `..` & null bytes; `isExistingSafeDirectory` checks `lstatSync` (no symlinks/executables); `spawn('explorer.exe', [resolved])` avoids shell interpolation. |
| **SSRF & Open Redirects** | High | Implemented | URL validation strictly restricted to `https:`, `http:`, and explicit desktop URI schemes (`vscode:`, `steam:`, `discord:`, `obsidian:`, `notion:`). Protocol-relative `//` redirects blocked. |
| **Brute Force & Account Lockout** | High | Implemented | Sliding-window rate limiting (`429 Retry-After`) + 5-attempt failure lockout (`60s` temporary cooldown) on Vault & Auth unlock routes. |
| **Row-Level Security (Cloud)** | Critical | Blueprint Ready | Complete Postgres RLS policies (`auth.uid() = user_id`) provided in `supabase/migrations/001_aki_postgres_rls.sql`. Requires Supabase project credentials to activate in cloud mode. |
| **Audit Logging** | Medium | Implemented | Immutable `audit_logs` table + structured JSON stdout logs (`src/lib/logger.ts`) excluding passwords and plaintext secrets. |
| **Dependency Vulnerabilities** | Medium | Verified | `npm audit` executed and tracked in CI workflow. |

---

## Remaining / Environment-Dependent Items
- **HTTPS / TLS Termination**: Enforced via `Strict-Transport-Security` header when deployed behind Vercel / Cloudflare / reverse proxy TLS. Local development runs over `http://localhost:3000`.
- **Supabase OAuth / WebAuthn Passkeys**: Requires external Supabase project URL & keys (`.env.example`); local mode provides email/password, magic-link token preview, and password-reset token flow without unconfigured external dependencies.
