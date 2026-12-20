# DEPLOYMENT.md — AI Ka Istemaal (AKI)

## 1. Local / Self-Hosted Production
```bash
npm ci
npm run typecheck && npm test && npm run build
npm run start
```
Or via Docker:
```bash
docker build -t aki-command-center .
docker run -p 3000:3000 -v $(pwd)/data:/app/data aki-command-center
```

## 2. Cloud Deployment (Vercel + Supabase)
1. Provision a Supabase project and apply `supabase/migrations/001_aki_postgres_rls.sql`.
2. Configure environment variables in Vercel (referencing `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only)
   - `AKI_SESSION_SECRET` (32+ byte random hex)
3. Verify CI checks (`.github/workflows/ci.yml`), run `GET /api/health`, and verify security headers on the deployed domain.
4. **Rollback**: Promote the previous verified Vercel deployment artifact; never run unreviewed destructive SQL migrations without taking a snapshot backup first.
