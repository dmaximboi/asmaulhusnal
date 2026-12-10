# Asma Clock

Asma Clock is a free Islamic clock and learning app. Owner: Maxim (Digital26). The product ships on three clients from one repository: the Netlify website, the Capacitor Android APK, and the Electron Windows island. English, French and Arabic are first-class. Arabic layouts are RTL.

This is the only Markdown file in the repository. It is both the public system description and the working guide for anyone who changes the code. The public website copy of this guide lives at `/docs`.

## What people get

The analog face is a 99 Names dial. The second hand completes one lap per minute. Each second lights the next Name. Allah is at the centre. Grey names have already passed in the current minute. Digital time uses Arabic numerals with a left-to-right time block on purpose.

Around that clock the same app holds:

- Prayer times (Muslim World League default), next prayer, and Qibla. On phones that support it, a live compass turns the rose.
- Exact-time Adhan on Android through native alarms. Notifications need permission on Android 13 and later.
- Fasting: suhoor, imsak, iftar. A Maghrib notice can carry the sourced iftar dua.
- Hijri and Gregorian calendar. The Hijri day turns at Maghrib. A plus or minus one day adjustment exists for local moon sighting.
- Routine planner tied to the five prayers, sourced duas, and Friday al-Kahf.
- Duas, morning and evening adhkar, and the 40 Rabbana. Every religious text cites a source. Nothing is invented.
- Learn: faceless salah diagrams, fasting notes, sourced etiquette.
- Dictionary by Arabic letter, with English and French search aliases, plus Arabic roots from cited lexicons.
- Three quiet word games. The Names of Allah are never game pieces. No gambling, no music, no pictures of people or animals.
- Civic: a reviewed community directory of local skills, with approximate map pins and Google sign-in.
- Android overlay island (sun or moon when collapsed) and a matching Windows island window.
- Home-screen widget, 2 by 2 cells, with the Names dial and Arabic date.
- Offline use through a versioned service worker. Settings stay in `localStorage` key `asma.v1`.

Downloads: Android APK and Windows installer from GitHub Releases. The website clock also installs as a PWA from the browser menu.

## How the website is laid out

- `/` landing page: what the product is, downloads, and every shipped feature.
- `/docs` this documentation for readers. Netlify rewrites `/docs` to `docs.html`.
- `/app.html` the full clock app (also opened from the landing Open in this browser control).
- `/civic` the Civic directory. Netlify rewrites `/civic` to `civic.html`.
- Settings inside the app: language, calculation method, location, sound, updates, About, and a bug report that posts to the Civic review workspace.

The landing page must list shipped work. It must not use a Soon block.

## Platforms

`web/` is the shared frontend: plain HTML, CSS and vanilla JavaScript. No frameworks, no npm packages inside `web/`, no inline scripts, no CDN scripts. Content Security Policy is in `index.html`, `app.html`, `civic.html`, `docs.html` and `island.html`.

`desktop/app` is generated from `web/` by `desktop/scripts/sync-web.js`. Never edit `desktop/app` by hand.

Android is Capacitor 6 wrapping `web/`, plus Kotlin for alarms, the widget, the overlay island, hardware back, and Google Credential Manager. Package id: `online.digital26.asmaclock`. WebView origin: `https://localhost`.

Windows is Electron. The island is a small always-on-top window. Notifications and installer behaviour must stay working. The installer is unsigned, so SmartScreen may warn.

All three clients use the same Netlify functions and Neon database. Never put database credentials, ImageKit private keys, or Google client secrets in `web/`, APKs, or the Windows installer.

A feature is not done because it works in a browser. Report web, Android, and Windows results, plus platform limits.

## Civic and Google sign-in

Civic is a user-submitted directory. Google sign-in and moderation do not verify religion, identity or background. Listings stay private until a moderator approves them. Public map pins are rounded (about 1 km). Exact coordinates and optional street labels stay in a private table. Phone numbers stay hidden unless the owner opts in.

### Why Google looked broken for so long

Neon Auth is Managed Better Auth. Users and sessions live in `neon_auth`. The vendored `@neon/neon-js` client defaults to a Better Auth adapter that does not actually run the Supabase-shaped methods Civic calls.

Civic must create the client with `SupabaseAuthAdapter`. That adapter maps:

- Website: `signInWithOAuth({ provider: 'google', options: { redirectTo: current page } })` onto Better Auth `/sign-in/social`. After Google, Neon sets the session cookie and writes `neon_auth.user` / `neon_auth.session`.
- Android: Google Credential Manager (in-app account sheet, not Chrome) returns an ID token. Civic calls `signInWithIdToken({ provider: 'google', token, nonce })`. The adapter exchanges that token with Better Auth. There is no Android redirect URI for this path. The WebView must not navigate to neonauth or accounts.google.com.

If the adapter is missing, Google can show an account picker and still leave Civic as Guest. Nothing is written in the database. Search and profile RPCs run as anonymous.

Windows does not run Google OAuth inside Electron. It opens the production Civic page in the system browser.

### Android Google errors

If Credential Manager or Play Services never returns a token, Neon never sees a login. Typical device text is that Google is unavailable. The plugin returns short codes (`timeout`, `cancelled`, `unavailable`, `failed`). Build 1.23 temporarily appends the Play Services message so the owner can read the real failure; revert those two diagnostic lines after the APK log is captured. Do not use website OAuth inside the APK: Capacitor would open Chrome, Google would return to `https://localhost/civic`, and that page cannot load in the phone browser.

Monday and Thursday sunnah fasts each get their own Fajr and Maghrib-eve alarms for the next week. The notice reads the yawm name (Yaomul-Ithnayn for Monday), the Hijri date, then a request to fast if able and share the reminder.

Civic moderator lists `directory_moderation_reports` and `asma_moderation_app_reports` live in migrations 005, 008 and 009. If the Data API returns PGRST202, apply 009 on the Civic Neon database and reload the PostgREST schema cache. `frame-ancestors` belongs on the HTTP CSP header in `web/_headers`, not in a meta element.

Android OAuth client (same Google Cloud project as the Web client):

- Package: `online.digital26.asmaclock`
- Release SHA-1: `0D:BB:4B:B8:F7:66:0A:D5:87:B2:3D:35:54:C2:1C:E8:C1:EE:70:B7` (Google Cloud Android OAuth client still requires this field)
- Release SHA-256: `5F:0D:2B:58:2E:A0:48:BB:65:B5:F5:DE:3D:28:05:9D:20:BB:34:D5:4C:DC:3C:D1:D2:34:48:FF:3D:55:16:A0` (Play App Signing, Play Integrity, and newer Google APIs)
- Also register Play App Signing fingerprints if distributing through Play
- Pass the Web client ID as `webClientId`. Never put the Android client ID there. Never put a client secret in the APK.

Trusted origins must include the production site and `https://localhost`.

Do not add `http://localhost` or `https://localhost` as a Google Cloud OAuth redirect URI. Google’s redirect URI is Neon’s callback (`.../neondb/auth/callback/google`). Android does not use a browser redirect. If Google opens a neonauth hostname and then fails to load, the app was using website OAuth. The APK must exchange an ID token in place. `https://localhost` belongs on Neon Auth trusted origins only.

Civic maps load OpenStreetMap tiles through `/.netlify/functions/map-tile` with a proper User-Agent. Direct OSM and Carto image URLs 403 or show an API-key tile in the APK.

### After a real session

`getSession()` must return a user. Civic paints the name instead of Guest, shows Sign out, and can call owner RPCs (`directory_my_profile`, `directory_save_profile`) and Data API queries with the JWT. Image uploads go through a Netlify function that verifies that JWT. Moderators are not auto-created: emails live in `directory_admin_email_allowlist` on Neon, plus `directory_admins`.

## Database and backend

SQL lives in `db/migrations/` (001 Civic directory through 008 app bug reports). Apply in order on production and on the isolated QA branch.

Public reads use public views, not base tables. Writes go through security-definer RPCs. RLS uses `auth.user_id()`. Anonymous can search approved listings. Authenticated owners edit only their rows. Moderators use queue and review RPCs.

Netlify functions in `netlify/functions/` include Civic config, Civic image upload, health, and app reports. Set Functions-scope variables in the Netlify UI, not in `netlify.toml`:

- Production: `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`, `NEON_DATA_API_URL`, `DATABASE_URL`
- Deploy previews: the matching `NEON_PREVIEW_*` variables so previews never write production
- Optional photos: `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT` (server only)

Health is GET-only, rate limited, and fails closed without `DATABASE_URL`.

## Repository layout

```
web/                 Shared app. Netlify publish directory.
android/             Capacitor and Kotlin.
desktop/             Electron. desktop/app is generated and gitignored.
netlify/functions/   Serverless API.
db/migrations/       Postgres.
tests/               Node tests. Run npm test.
.github/workflows/   Android, Windows, and Netlify production deploys.
DOCUMENT.md          This file. The only Markdown file in git.
```

GitHub `main` is the source of the website. Netlify must publish the `web/` folder from this repository, production branch `main`, with auto publishing on. If `https://asmaulhusnal.netlify.app/version.json` shows an older `apkCode` than git, the live site is frozen: open Netlify Deploys and Trigger deploy. `/docs` and `/civic` return 404 until that publish finishes. To deploy from GitHub Actions, set repository secrets `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID`.

Do not rename globals `AsmaData`, `AsmaCore`, `NAMES`, or the key `asma.v1`.

Bump `web/sw.js` cache name when web assets change. Keep `web/version.json`, `web/app.js` `APP_BUILD` / `APP_NAME`, and Android `versionCode` / `versionName` in lockstep.

## Rules for changes

1. Vanilla `web/` only. Exceptions: `desktop/` and `android/`.
2. Small steps. One feature per change.
3. No secrets in git.
4. Never invent Quran, hadith, dua, or Arabic root text. Cite sources. Do not guess diacritics.
5. No em dashes, no emojis, no music, no images of people or animals in the app.
6. No Names of Allah as game pieces.
7. Add or update tests when changing prayer or calendar maths in `core.js`.
8. Ask when unclear.
9. Commit and push only when the owner asks.

## How to run tests and clients

```
npm test
npx cap sync android
node desktop/scripts/sync-web.js
```

Serve `web/` with any static server to view `/`, `/docs`, `/app.html`, and `/civic.html`.

## Audio licences

Adhan files are documented in `docs/AUDIO-LICENCES.txt`. Keep that file. Do not add other music.

## What this file replaced

Older scattered Markdown (project guide, README, Civic database notes, Android Google notes, security setup) is folded here so git holds one document.
