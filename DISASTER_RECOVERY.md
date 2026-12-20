# DISASTER_RECOVERY.md — AI Ka Istemaal (AKI)

## Recovery Objectives (Local-First Single Node)
- **RPO (Recovery Point Objective)**: On-demand snapshot + daily backup cadence (configurable via `POST /api/security` `create_backup` or `GET /api/export`).
- **RTO (Recovery Time Objective)**: < 5 minutes on local workstation or Docker host.

## Backup & Restoration Procedures
1. **Create Snapshot Backup**:
   - In UI: **Security Matrix → Soft-Delete Trash & Backups → Create Snapshot** (writes timestamped JSON to `data/backups/`), or **Settings → Export JSON Backup**.
2. **Restore Workspace**:
   - In UI: **Settings → Import Backup JSON** (merges validated non-duplicate resources, goals, tasks, and settings via `POST /api/import`).
   - Full SQLite restore: stop the Node process, restore `data/aki.db` from backup storage, and restart `npm run start`.
3. **Vault Recovery**:
   - Encrypted `vault_entries` require the original Master Passphrase (or rotated passphrase); secrets are never exported in plaintext JSON backups.
