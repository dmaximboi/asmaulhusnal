# Asma Clock security hardening setup

## Neon environment variables

Civic no longer falls back to hard-coded Neon endpoints. Configure the following in Netlify.

Production deploy context:
- `NEON_AUTH_BASE_URL`
- `NEON_AUTH_JWKS_URL`
- `NEON_DATA_API_URL`
- `DATABASE_URL`

Deploy Preview and Branch Deploy contexts must use a separate Neon branch:
- `NEON_PREVIEW_AUTH_BASE_URL`
- `NEON_PREVIEW_AUTH_JWKS_URL`
- `NEON_PREVIEW_DATA_API_URL`
- `NEON_PREVIEW_DATABASE_URL`

Keep `IMAGEKIT_PRIVATE_KEY` and `IMAGEKIT_URL_ENDPOINT` server-side. Never use a browser-exposed `VITE_`, `NEXT_PUBLIC_`, or similar prefix for private credentials. The preview database variables must point to the preview Neon branch, not the production branch.

If the preview variables are absent, Civic deliberately reports itself as not ready on preview deployments rather than connecting to production.

## Database migration

Review and apply migrations `db/migrations/006_civic_security_hardening.sql` and `db/migrations/007_health_rate_limit.sql` to each Neon branch used by the app, in numerical order. Migration 006:
- creates a shared, atomic database-backed rate limiter for profile photo uploads;
- removes direct authenticated INSERT permission on reports, forcing use of the validated report RPC;
- rejects reports targeting a service that is not active and approved.

Migration 007 adds a shared database-backed limit of 30 health checks per client IP per minute. It stores only a salted hash of the client IP. Until migration 007 is applied, the health endpoint intentionally returns a generic unavailable response rather than bypassing the shared limit.

The GitHub PostgreSQL workflow applies migrations to a disposable PostgreSQL service only. It does not modify either live Neon branch.

## Photo upload behaviour

The upload function requires the relevant environment's `DATABASE_URL` and migration 006. If the database quota function is missing or unavailable, uploads fail closed with a temporary-unavailable response rather than bypassing the quota.

The 10-minute limits are eight uploads per authenticated user and twenty per client IP. Only keyed hashes are stored in the rate-limit table; raw user IDs and IP addresses are not stored.
