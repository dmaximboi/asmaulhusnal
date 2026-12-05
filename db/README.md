# Civic directory database

Migrations live in `migrations/001_civic_directory.sql` through `008_app_bug_reports.sql`. Apply them in order on production and on `civic-integration-qa`. Apply `005` on the QA branch and prove the pin-rounding test before production. Apply `008` so Settings bug reports appear in the Civic review workspace.

## Important

- This migration has been applied to both the production Neon branch and the isolated `civic-integration-qa` branch. A pre-migration snapshot was created. The production branch is not protected because the current Neon plan has reached its protected-branch limit.
- Neon Auth created the `anonymous` and `authenticated` roles and the `auth.user_id()` helper before migration application.
- Public directory reads must use `directory_public_profiles` and `directory_public_services`, not the base tables.
- Phone and WhatsApp values are returned by the public views only when the profile owner sets `contact_visibility = 'public'`.
- Exact latitude, longitude and the optional street-address label live in `directory_private_locations`. Public search rounds those coordinates to two decimals before distance sorting and ordering, then returns only that approximate map point and a coarse distance band.
- Profiles store a social platform and handle; service records store searchable keyword terms so related work (for example, kitchen, cooking and catering) can be discovered together.
- `directory_search_services(search_text, viewer_lat, viewer_lon, limit_count)` returns approved listings, applies keyword matching, sorts by proximity when a location is supplied, and returns a coarse distance band rather than a provider's coordinates.
- Profile and service approval fields are protected by triggers. The Civic tab includes an admin-only queue backed by `directory_moderation_queue` and `directory_review_profile`; moderators can approve, reject and optionally mark a profile verified.
- Do not put `DATABASE_URL`, ImageKit private keys, or any privileged database credential in `web/`, Android assets, or the Windows installer.

The Civic client and Netlify endpoints are implemented. The migration is now applied to the Asmaulhusnal production branch and to the isolated `civic-integration-qa` branch. Neon Data API is enabled on both branches with Neon Auth JWT validation, only the `public` schema exposed, a 100-row response cap, and no default broad table grants. The production and QA Neon endpoints are known and the Auth origins are allowlisted on both branches. Netlify runtime variables must be entered in the Netlify UI or API with the Functions scope; values in `netlify.toml` are build-only and are not visible to serverless functions. PostgreSQL migration and disposable Neon Data API anonymous-search/privacy smoke tests passed. The anonymous role can read only the public views and execute the approved-service search RPC; it cannot read base profile tables or submit a profile. Authenticated writes are limited to the owner-bound RPCs and moderator-only RPCs. Profile photo uploads require `IMAGEKIT_PRIVATE_KEY` and `IMAGEKIT_URL_ENDPOINT`; no ImageKit public key is needed because uploads are sent from the Netlify server function using the private key. The browser never receives that key. The upload function verifies a Neon Auth JWT and enforces a 1 MB image limit. JPEG, PNG and WebP magic bytes are checked before ImageKit receives the file. The database only stores ImageKit HTTPS avatar URLs. Production Neon Auth now uses the project's own standard Google OAuth provider. Android Civic uses a native Google Credential Manager bridge and exchanges the returned ID token with Neon Auth; Windows opens Civic in the system browser instead of attempting OAuth in Electron. The Android bridge still requires an Android OAuth client in the same Google Cloud project, registered with package `online.digital26.asmaclock` and release SHA-1 `0D:BB:4B:B8:F7:66:0A:D5:87:B2:3D:35:54:C2:1C:E8:C1:EE:70:B7`, followed by a physical-device sign-in test. Civic is a user-submitted community directory: Google sign-in and moderation do not verify a member's religion, identity or background.

## Protected Civic moderator workspace

The moderator workspace is an unlisted page. It has no separate login form: moderators sign in with Google from the Civic page. Civic checks `is_directory_admin()` and redirects authorised accounts to the workspace; a non-moderator who opens the route directly is sent back to Civic. The database remains the authority for queue and review permissions. Approved emails belong in the private `directory_admin_email_allowlist` table on Neon, not in git. Only a matching verified, unbanned Neon Auth user is granted moderator access. Other moderators can still be added by authenticated user ID to `public.directory_admins`.

## Approved moderator accounts

Insert verified moderator emails on Neon with `insert into public.directory_admin_email_allowlist (email) values (...) on conflict do nothing;`. Each account must sign in once with Google so Neon Auth creates its user record. If Google OAuth consent is still in Testing mode, add those accounts under Google Auth Platform, Audience, Test users. Other moderators can be added by their verified Neon user ID to `public.directory_admins` after checking the account.

Never expose `DATABASE_URL`, a service-role credential, or an ImageKit private key in web, Android or Windows assets.


## Netlify Civic environment variables

Set these in the Netlify UI (Site configuration → Environment variables) with the Functions scope. Use different Neon values for Production and Deploy Previews. Do not place them in `netlify.toml`: Netlify does not expose TOML-defined values to function runtime.

| Variable | Required | Production value | Deploy Preview value |
|---|---|---|---|
| `NEON_AUTH_BASE_URL` | Yes | `https://ep-frosty-poetry-bhy1c2x8.neonauth.c-10.eu-central-1.aws.neon.tech/neondb/auth` | `https://ep-silent-bread-bhkkvr8b.neonauth.c-10.eu-central-1.aws.neon.tech/neondb/auth` |
| `NEON_AUTH_JWKS_URL` | Yes for photo uploads | `https://ep-frosty-poetry-bhy1c2x8.neonauth.c-10.eu-central-1.aws.neon.tech/neondb/auth/.well-known/jwks.json` | `https://ep-silent-bread-bhkkvr8b.neonauth.c-10.eu-central-1.aws.neon.tech/neondb/auth/.well-known/jwks.json` |
| `NEON_DATA_API_URL` | Yes | `https://ep-frosty-poetry-bhy1c2x8.apirest.c-10.eu-central-1.aws.neon.tech/neondb/rest/v1` | `https://ep-silent-bread-bhkkvr8b.apirest.c-10.eu-central-1.aws.neon.tech/neondb/rest/v1` |
| `IMAGEKIT_PRIVATE_KEY` | Optional; required for profile photos | Same ImageKit private key | Same ImageKit private key |
| `IMAGEKIT_URL_ENDPOINT` | Optional; required for profile photos | Same ImageKit URL endpoint | Same ImageKit URL endpoint |

Civic registration, sign-in and search need the first three settings and Google OAuth enabled in Neon Auth. Profile-picture upload additionally needs both ImageKit settings and the JWKS URL. The public config endpoint reports photo upload as unavailable unless all four upload-verification/storage settings are present.

### Google OAuth setup

Replace the development shared Google provider with your own Google OAuth client ID and client secret in both the production and QA Neon Auth branches. In Google Cloud Console, add these authorised redirect URIs:

- Production: `https://ep-frosty-poetry-bhy1c2x8.neonauth.c-10.eu-central-1.aws.neon.tech/neondb/auth/callback/google`
- QA / deploy preview: `https://ep-silent-bread-bhkkvr8b.neonauth.c-10.eu-central-1.aws.neon.tech/neondb/auth/callback/google`

Add these authorised JavaScript origins for the site and preview:

- `https://asmaulhusnal.app` (custom production domain, if used)
- `https://asmaulhusnal.netlify.app` (Netlify production domain)
- `https://deploy-preview-2--asmaulhusnal.netlify.app` (QA preview)

If Google requests the Managed Better Auth origin as a JavaScript origin, also add the scheme-and-host origins for the production and QA `NEON_AUTH_BASE_URL` values shown above.

Both origins are already on the matching Neon Auth trusted-origin lists. The app's `callbackURL` is the post-login return page; it is not the Google OAuth redirect URI.

### GitHub Actions Android signing secrets

The Android workflow also requires these GitHub Actions repository secrets to create a signed APK:

- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

Keep the keystore and passwords in GitHub Actions secrets, never in the repository or Netlify. Back up the signing keystore securely; losing it can prevent updates to existing installations.

### Not an environment variable

The first Civic moderator is bootstrapped by inserting the moderator's authenticated Neon user ID into `public.directory_admins`, as described above. Google OAuth credentials are configured in Neon Auth's provider settings, not in the Netlify browser-visible config endpoint.


### Android OAuth client registration

The Android package is `online.digital26.asmaclock`. In the same Google Cloud project as the Web OAuth client, create an OAuth client of type Android and register the release SHA-1 `0D:BB:4B:B8:F7:66:0A:D5:87:B2:3D:35:54:C2:1C:E8:C1:EE:70:B7`. The native plugin uses the Web Client ID as its `webClientId`; never substitute the Android client ID there. Add the local debug signing fingerprint separately only if testing locally signed debug builds, and add the Play App Signing SHA-1 if distributing through Google Play.


### QA Google OAuth preview branch

The QA branch uses its own Neon Auth issuer and must have a standard Google OAuth provider configured independently. The QA deploy preview host `https://deploy-preview-4--asmaulhusnal.netlify.app` has been added to its trusted domains. In Neon Console, switch to the QA branch, open Settings → Better Auth → OAuth providers → Google, and configure the same Web OAuth Client ID and Client Secret used by production. Register the QA callback URI `https://ep-silent-bread-bhkkvr8b.neonauth.c-10.eu-central-1.aws.neon.tech/neondb/auth/callback/google` in Google Cloud Console. The production branch remains separate and unchanged. Do not use shared Google keys for QA sign-in.
