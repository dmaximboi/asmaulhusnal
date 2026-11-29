# Civic directory database

The first migration is in `migrations/001_civic_directory.sql`.

## Important

- This migration has been applied to both the production Neon branch and the isolated `civic-integration-qa` branch. A pre-migration snapshot was created. The production branch is not protected because the current Neon plan has reached its protected-branch limit.
- Neon Auth created the `anonymous` and `authenticated` roles and the `auth.user_id()` helper before migration application.
- Public directory reads must use `directory_public_profiles` and `directory_public_services`, not the base tables.
- Phone and WhatsApp values are returned by the public views only when the profile owner sets `contact_visibility = 'public'`.
- Exact latitude, longitude and the optional street-address label live in `directory_private_locations`. Public search never returns the exact pin: it returns a two-decimal approximate map point (roughly a kilometre in scale) and a coarse distance band.
- Profiles store a social platform and handle; service records store searchable keyword terms so related work (for example, kitchen, cooking and catering) can be discovered together.
- `directory_search_services(search_text, viewer_lat, viewer_lon, limit_count)` returns approved listings, applies keyword matching, sorts by proximity when a location is supplied, and returns a coarse distance band rather than a provider's coordinates.
- Profile and service approval fields are protected by triggers. The Civic tab includes an admin-only queue backed by `directory_moderation_queue` and `directory_review_profile`; moderators can approve, reject and optionally mark a profile verified.
- Do not put `DATABASE_URL`, ImageKit private keys, or any privileged database credential in `web/`, Android assets, or the Windows installer.

The Civic client and Netlify endpoints are implemented. The migration is now applied to the Asmaulhusnal production branch and to the isolated `civic-integration-qa` branch. Neon Data API is enabled on both branches with Neon Auth JWT validation, only the `public` schema exposed, a 100-row response cap, and no default broad table grants. The production and QA Neon endpoints are known and the Auth origins are allowlisted on both branches. Netlify runtime variables must be entered in the Netlify UI or API with the Functions scope; values in `netlify.toml` are build-only and are not visible to serverless functions. PostgreSQL migration and disposable Neon Data API anonymous-search/privacy smoke tests passed. The anonymous role can read only the public views and execute the approved-service search RPC; it cannot read base profile tables or submit a profile. Authenticated writes are limited to the owner-bound RPCs and moderator-only RPCs. Profile photo uploads require `IMAGEKIT_PRIVATE_KEY` and `IMAGEKIT_URL_ENDPOINT`; no ImageKit public key is needed because uploads are sent from the Netlify server function using the private key. The browser never receives that key. The upload function verifies a Neon Auth JWT and enforces a 4 MB image limit. Production Google OAuth still needs the project's own Google OAuth client ID and secret (Neon's shared Google provider is for development). Native Android/Electron OAuth return handling still needs implementation and device testing. Civic is a user-submitted community directory: Google sign-in and moderation do not verify a member's religion, identity or background.

## Web moderator dashboard

The standalone moderator page is available at `https://asmaulhusnal.netlify.app/admin.html`. It uses the same Neon Auth Google sign-in as Civic, then calls `is_directory_admin()` before showing the moderation queue. Google sign-in alone never grants moderator access. A signed-in non-moderator sees their Neon user ID so the project owner can add it to `public.directory_admins` after verifying the account. The queue and review actions remain protected by database functions and row-level permissions.

## First moderator bootstrap

1. Open `https://asmaulhusnal.netlify.app/admin.html` and sign in with the Google account that should own moderation.
2. If the account is not yet a moderator, the page displays its Neon user ID. Copy that exact ID and give it to the project owner for activation.
3. The project owner adds the verified ID in the production Neon SQL editor:

   `insert into public.directory_admins (user_id) values ('YOUR USER ID') on conflict do nothing;`

4. Sign out and sign back in. The dashboard will then display the moderation queue.

Do not add an account to `directory_admins` based only on an unverified message or display name.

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
