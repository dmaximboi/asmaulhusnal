# Civic directory database

The first migration is in `migrations/001_civic_directory.sql`.

## Important

- This migration is prepared in GitHub only. It has **not** been applied to the production Neon database.
- Apply it to a disposable Neon branch first and verify that Neon Auth has created the `anonymous` and `authenticated` roles and the `auth.user_id()` helper.
- Public directory reads must use `directory_public_profiles` and `directory_public_services`, not the base tables.
- Phone and WhatsApp values are returned by the public views only when the profile owner sets `contact_visibility = 'public'`.
- Exact latitude and longitude live in `directory_private_locations` and are deliberately absent from the public views.
- Profile and service approval fields are protected by triggers and can only be changed by an authenticated directory moderator.
- Do not put `DATABASE_URL`, ImageKit private keys, or any privileged database credential in `web/`, Android assets, or the Windows installer.

The Netlify API still needs to verify Neon Auth access tokens, enforce request limits, validate profile/service payloads, and use parameterised SQL. Do not expose the database connection string to clients.
