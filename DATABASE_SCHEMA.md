# DATABASE_SCHEMA.md — AI Ka Istemaal (AKI)

## 1. Local Engine (`node:sqlite` WAL)
Stored at `AKI_DB_PATH` (default: `./data/aki.db`). Forward migrations are tracked in `schema_migrations`:

1. `001_initial`: `resources`, `goals`, `tasks`, `focus_sessions`, `activity_logs`, `vault_config`, `vault_entries`, `workspace_settings`.
2. `002_soft_deletes_security_ops`: `deleted_at` soft-delete columns on `resources` & `tasks`, `api_keys`, `audit_logs`, `feature_flags`, `engineering_checklist`, indexes.
3. `003_calendar_and_milestones`: `calendar_events` + `idx_calendar_date`.
4. `004_auth_profiles_notifications_folders`: `users`, `profiles`, `auth_sessions`, `auth_tokens`, `project_milestones`, `bookmark_folders`, `notifications`, `user_integrations` + relational FKs (`ON DELETE CASCADE`) and lookup indexes.

## 2. Cloud Production Schema (PostgreSQL + Supabase RLS)
See [supabase/migrations/001_aki_postgres_rls.sql](./supabase/migrations/001_aki_postgres_rls.sql) for the normalized 19-table Postgres DDL (`profiles`, `applications`, `websites`, `projects`, `project_milestones`, `project_tasks`, `games`, `courses`, `course_modules`, `social_accounts`, `bookmark_folders`, `bookmarks`, `goals`, `tasks`, `calendar_events`, `notifications`, `activity_logs`, `dashboard_preferences`, `user_integrations`) with check constraints, indexes, and strict `auth.uid() = user_id` Row-Level Security policies.
