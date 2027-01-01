# SBDN Database Guide

This directory contains the PostgreSQL schema and maintenance scripts for the Smart Blood Donation Network (SBDN).

## Files
- `schema.sql` — Full idempotent PostgreSQL schema matching the live Neon database (9 tables, foreign keys, `users_email_key`, `users_license_number_unique_idx`, and lookup indexes).
- `cleanup_duplicates.sql` — Review-first SQL queries to inspect/deduplicate `emergency_responses` and `users.phone` before enabling unique indexes.

## Setup on a Fresh Database
1. Create a PostgreSQL database (Neon, Supabase, or local Postgres).
2. Run:
   ```bash
   psql "$DATABASE_URL" -f database/schema.sql
   ```
3. Configure `server/.env` with `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
4. Start the backend (`npm run dev:server` from the repo root, or `npm run dev` inside `server/`). The server automatically creates the default admin account from `ADMIN_EMAIL` / `ADMIN_PASSWORD` on startup if it does not exist yet.

## SSL Notes
- Hosted Neon PostgreSQL requires SSL (`ssl: { rejectUnauthorized: false }` in `server/config/db.js`).
- On a local PostgreSQL instance without SSL, set SSL conditionally based on the connection string.

## Pending Data Cleanups (Live Neon DB)
Two pre-existing duplicate sets were detected and intentionally left untouched:
- `users.phone`: `0900460680` (IDs `3, 11`) and `0901072272` (IDs `2, 4, 13`)
- `emergency_responses (request_id, donor_id)`: `(12, 14)` (9 rows) and `(1, 14)` (2 rows)

See `cleanup_duplicates.sql` to clean them up and lock in unique indexes.
