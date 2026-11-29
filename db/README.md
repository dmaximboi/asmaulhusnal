# Civic directory database

The first migration is in `migrations/001_civic_directory.sql`.

## Important

- This migration is prepared in GitHub only. It has **not** been applied to the production Neon database.
- Apply it to a disposable Neon branch first and verify that Neon Auth has created the `anonymous` and `authenticated` roles and the `auth.user_id()` helper.
- Public directory reads must use `directory_public_profiles` and `directory_public_services`, not the base tables.
- Phone and WhatsApp values are returned by the public views only when the profile owner sets `contact_visibility = 'public'`.
- Exact latitude, longitude and the optional street-address label live in `directory_private_locations`. Public search never returns the exact pin: it returns a two-decimal approximate map point (roughly a kilometre in scale) and a coarse distance band.
- Profiles store a social platform and handle; service records store searchable keyword terms so related work (for example, kitchen, cooking and catering) can be discovered together.
- `directory_search_services(search_text, viewer_lat, viewer_lon, limit_count)` returns approved listings, applies keyword matching, sorts by proximity when a location is supplied, and returns a coarse distance band rather than a provider's coordinates.
- Profile and service approval fields are protected by triggers. The Civic tab includes an admin-only queue backed by `directory_moderation_queue` and `directory_review_profile`; moderators can approve, reject and optionally mark a profile verified.
- Do not put `DATABASE_URL`, ImageKit private keys, or any privileged database credential in `web/`, Android assets, or the Windows installer.

The Civic client and Netlify endpoints are implemented. The migration and end-to-end registration/moderation/search/privacy smoke test pass in CI against a disposable PostgreSQL 16 instance with a minimal Neon Auth `auth.user_id()` shim. This validates PostgreSQL syntax and the main RLS/RPC flow, but it does not replace a disposable Neon Data API/Auth integration test; the live database connection is not enabled yet. Before live registration and search, enable Neon Data API on a disposable branch, set `NEON_DATA_API_URL` to the complete Data API REST endpoint (including `/rest/v1`) in Netlify, configure Google OAuth in Neon Auth with the web callback origin, and test the RLS policies and `directory_search_services`, `directory_save_profile`, `directory_my_profile`, `directory_moderation_queue` and `directory_review_profile` RPCs. Profile photo uploads require `IMAGEKIT_PRIVATE_KEY` and `IMAGEKIT_URL_ENDPOINT`; the upload function verifies a Neon Auth JWT and enforces a 4 MB image limit. Native Android/Electron OAuth return handling still needs implementation and device testing. Civic is a user-submitted community directory: Google sign-in and moderation do not verify a member's religion, identity or background.

## First moderator bootstrap

1. Sign in to Civic and submit a profile once. It will remain pending until reviewed.
2. In the Neon SQL editor, look up the exact `user_id` for your profile:

   `select user_id, display_name from public.directory_profiles where display_name = 'YOUR EXACT DISPLAY NAME';`

3. Add that exact user ID as a moderator:

   `insert into public.directory_admins (user_id) values ('YOUR USER ID') on conflict do nothing;`

4. Sign out and back in (or reopen Civic). The moderator queue will then appear for that account.

Never expose `DATABASE_URL`, a service-role credential, or an ImageKit private key in web, Android or Windows assets.
