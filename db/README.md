# Civic directory database

The first migration is in `migrations/001_civic_directory.sql`.

## Important

- This migration is prepared in GitHub only. It has **not** been applied to the production Neon database.
- Apply it to a disposable Neon branch first and verify that Neon Auth has created the `anonymous` and `authenticated` roles and the `auth.user_id()` helper.
- Public directory reads must use `directory_public_profiles` and `directory_public_services`, not the base tables.
- Phone and WhatsApp values are returned by the public views only when the profile owner sets `contact_visibility = 'public'`.
- Exact latitude, longitude and the optional street-address label live in `directory_private_locations` and are deliberately absent from public views and search results. Search can sort by proximity but returns only coarse distance bands.
- Profiles store a social platform and handle; service records store searchable keyword terms so related work (for example, kitchen, cooking and catering) can be discovered together.
- `directory_search_services(search_text, viewer_lat, viewer_lon, limit_count)` returns approved listings, applies keyword matching, sorts by proximity when a location is supplied, and returns a coarse distance band rather than a provider's coordinates.
- Profile and service approval fields are protected by triggers and can only be changed by an authenticated directory moderator.
- Do not put `DATABASE_URL`, ImageKit private keys, or any privileged database credential in `web/`, Android assets, or the Windows installer.

The Civic client/API is not connected yet. Before enabling live registration and search, enable Neon Data API on a disposable branch, set `NEON_DATA_API_URL` to the complete Data API REST endpoint (including `/rest/v1`) in Netlify, configure Google OAuth in Neon Auth with the web callback origin, and test the RLS policies and `directory_search_services`, `directory_save_profile` and `directory_my_profile` RPCs. The app must use a Neon Auth access token with the Data API; never expose `DATABASE_URL`, a service-role credential, or any privileged key in web, Android or Windows assets. Add request limits, input validation and moderation before opening registration to the public.
