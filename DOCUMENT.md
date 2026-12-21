# Asma Clock

Asma Clock is a free Islamic clock and learning app. Owner: Maxim (Digital26). The product ships on three clients from one repository: the Vercel website, the Capacitor Android APK, and the Electron Windows island. English, French and Arabic are first-class. Arabic layouts are RTL.

This is the main product description and working guide for anyone who changes the code. Feature-specific operational documents live in `/docs` and should be updated alongside implementation changes.

## Feature operations and implementation contracts\n\n- [Civic and Premium Adhan operations](docs/civic-and-premium-adhan-operations.md) — public/private data, location collection, work-post rules, admin moderation, device bug reports, subscription-gated Adhan downloads, local storage and release checks.\n- [Civic security](docs/civic-security.md) — authentication, authorisation, database controls and outstanding provider requirements.\n- [Civic billing](docs/civic-billing.md) — Bachs checkout, webhook handling and environment requirements.\n\n## What people get

The analog face is a 99 Names dial. The second hand completes one lap per minute. Each second lights the next Name. Allah is at the centre. Grey names have already passed in the current minute. Digital time uses Arabic numerals with a left-to-right time block on purpose.

Around that clock the same app holds:

- Prayer times (Muslim World League default), next prayer, and Qibla. On phones that support it, a live compass turns the rose.
- Exact-time Adhan on Android through native alarms. The Adhan notice has Stop adhan and Prayed, so you can stop the sound or mark the salah. Prayed ticks that prayer on the daily salah task list and stops the adhan. A finished salah on the Prayer page shows a check. Notifications need permission on Android 13 and later.
- Daily salah ticks with a streak, stored in `asma.v1`. A salah can be marked only while its time is still open. A missed salah stays missed.
- Fasting: suhoor, imsak, iftar, and the sunnah-day notices. The clock shows the fasting card only on a fasting day. In Ramadan the countdown is on by itself, and the Prayer page records each day; only the current Hijri day can be marked. On a sunnah day (Monday, Thursday, the white days, Arafah, Ashura, and a day of the six of Shawwal) a switch appears so that day can be marked. Ordinary days do not show the card. If every day of that Ramadan is marked, the last day shows a short congratulations when that page is opened. Monday and Thursday sunnah fasts each keep their own Fajr and Maghrib-eve alarms. A Maghrib notice can carry the sourced iftar dua. The Maghrib Adhan plays first; fasting notices wait four minutes.
- Greeting notices on the Hijri dates the Prophet himself observed: Ashura, the first of Ramadan, Eid al-Fitr, the Day of Arafah, and Eid al-Adha. One day before Ramadan, and the evenings before the two Eids, the phone sends a short greeting. Nothing extra is invented.
- Hijri and Gregorian calendar. The Hijri day turns at Maghrib. A plus or minus one day adjustment exists for local moon sighting.
- Routine planner tied to the five prayers, sourced duas, and Friday al-Kahf.
- Duas, morning and evening adhkar, and the 40 Rabbana. Every religious text cites a source. Nothing is invented.
- Learn: faceless salah diagrams and prophetic medicine (hadith-attested materials, with research and safety notes kept separate from the narration). Common mistakes and What if keep every earlier card and add school-aware cases on doubt, sujud as-sahw, the imam, nawafil, travel, missed prayers, and recognised differences among the four Sunni schools. That material is a comparative guide, not a personal fatwa. Each medicine card includes a freely licensed photo of the material, with the photographer and license on the detail. The photos show plants, seeds, resins, minerals, or the substance itself. The medicine search filters the cards in place, in English, French, or Arabic. How to pray has the same kind of search across the seven salah sections. Where the four Sunni schools differ on wudu, tayammum, or the prayer itself, the card keeps the practice it already taught and names the other school rulings beside it. It reads each card title and the card text, the result shows the matching passage, and a result opens that card. Text can be copied only in Duas and Learn. Search boxes and settings fields stay editable.
- Dictionary by Arabic letter, with English and French search aliases. A word card can still show a cited lexical root. There is no separate root library.
- Three quiet word games. The Names of Allah are never game pieces. No gambling, no music, no pictures of people or animals.
- Civic: a reviewed community directory of local skills, with approximate map pins and Google sign-in.
- Android overlay island (sun or moon when collapsed) and a matching Windows island window.
- Home-screen widget, 2 by 2 cells, with the Names dial and Arabic date. It paints as soon as it is placed, keeps a minute alarm if the live tick service cannot start, and redraws after reboot or a clock change.
- Offline use through a versioned service worker. Settings stay in `localStorage` key `asma.v1`.

Downloads: Android APK and Windows installer from GitHub Releases. The website clock also installs as a PWA from the browser menu. When a newer APK is available, Open download opens that GitHub file in the phone browser.

## How the website is laid out

- `/` landing page: what the product is, downloads, and every shipped feature.
- `/docs` this documentation for readers. Vercel rewrites `/docs` to `docs.html`.
- `/app.html` the full clock app (also opened from the landing Open in this browser control).
- `/civic` the Civic directory. Vercel rewrites `/civic` to `civic.html`.
- Settings inside the app: language, calculation method, location, sound, updates, About, and a bug report that posts over the internet to `/api/app-report`. The Civic review workspace has a Bug report tab that shows what was sent, the platform, the app build, and the time.

The landing page must list shipped work. It must not use a Soon block.

## Platforms

`web/` is the shared frontend: plain HTML, CSS and vanilla JavaScript. No frameworks, no npm packages inside `web/`, no inline scripts, no CDN scripts. Content Security Policy is in `index.html`, `app.html`, `civic.html`, `docs.html` and `island.html`.

`desktop/app` is generated from `web/` by `desktop/scripts/sync-web.js`. Never edit `desktop/app` by hand.

Android is Capacitor 6 wrapping `web/`, plus Kotlin for alarms, the widget, the overlay island, hardware back, and Google Credential Manager. Package id: `online.digital26.asmaclock`. WebView origin: `https://localhost`.

The Civic mark at `web/icons/civic-logo.jpg` is the one app logo. The website, PWA, notifications, Android launcher, Android splash, and Windows installer all use that image. Do not add a second logo.

Windows is Electron. The island is a small always-on-top window. Notifications and installer behaviour must stay working. The installer is unsigned, so SmartScreen may warn.

All three clients use the same Vercel `/api` backend and the Neon database. Never put database credentials, ImageKit private keys, or Google client secrets in `web/`, APKs, or the Windows installer.

A feature is not done because it works in a browser. Report web, Android, and Windows results, plus platform limits.

## Civic and Google sign-in

Civic is a user-submitted directory. Google sign-in and moderation do not verify religion, identity or background. Listings stay private until a moderator approves them. Public map pins are rounded (about 1 km). Exact coordinates and optional street labels stay in a private table. Phone numbers stay hidden unless the owner opts in.

### Why Google looked broken for so long

Neon Auth is Managed Better Auth. Users and sessions live in `neon_auth`. The vendored `@neon/neon-js` client defaults to a Better Auth adapter that does not actually run the Supabase-shaped methods Civic calls.

Civic must create the client with `SupabaseAuthAdapter`. That adapter maps:

- Website: `signInWithOAuth({ provider: 'google', options: { redirectTo: current page } })` onto Better Auth `/sign-in/social`. After Google, Neon sets the session cookie and writes `neon_auth.user` / `neon_auth.session`.
- Android: Managed Neon Auth currently ignores a Google ID token on `/sign-in/social` and returns a browser start URL instead. The adapter then reports `Failed to sign in with ID token`. The APK therefore starts Google in the phone browser. Civic posts `/sign-in/social` from the WebView so the session challenge cookie stays in the app, opens only the Neon `sign-in/social/init` address, and returns through `civic-oauth-return.html` to `online.digital26.asmaclock://civic-auth`. The WebView then loads `civic.html` with `neon_auth_session_verifier`, and `getSession()` exchanges that verifier. The WebView itself must not navigate to neonauth or accounts.google.com.

If the adapter is missing, Google can show an account picker and still leave Civic as Guest. Nothing is written in the database. Search and profile RPCs run as anonymous.

Windows does not run Google OAuth inside Electron. It opens the production Civic page in the system browser.

### Android Google errors

The phone browser must return to `https://asmaulhusnal.vercel.app/civic-oauth-return.html`, not to `https://localhost/civic`. The return page sends only the session verifier back into the app. If the verifier is missing or the challenge cookie was not stored, Civic stays signed out and logs the failure.

Monday and Thursday sunnah fasts each get their own Fajr and Maghrib-eve alarms for the next week. The notice reads the yawm name (Yaomul-Ithnayn for Monday), the Hijri date, then a request to fast if able and share the reminder.

Civic moderator lists `directory_moderation_reports` and `asma_moderation_app_reports` live in migrations 005, 008 and 009. If the Data API returns PGRST202, apply 009 on the Civic Neon database and reload the PostgREST schema cache. `frame-ancestors` belongs on the HTTP CSP header in `vercel.json`, not in a meta element.

Android OAuth client (same Google Cloud project as the Web client):

- Package: `online.digital26.asmaclock`
- Release SHA-1: `0D:BB:4B:B8:F7:66:0A:D5:87:B2:3D:35:54:C2:1C:E8:C1:EE:70:B7` (Google Cloud Android OAuth client still requires this field)
- Release SHA-256: `5F:0D:2B:58:2E:A0:48:BB:65:B5:F5:DE:3D:28:05:9D:20:BB:34:D5:4C:DC:3C:D1:D2:34:48:FF:3D:55:16:A0` (Play App Signing, Play Integrity, and newer Google APIs)
- Also register Play App Signing fingerprints if distributing through Play
- Pass the Web client ID as `webClientId`. Never put the Android client ID there. Never put a client secret in the APK.

Trusted origins must include `https://asmaulhusnal.vercel.app` and `https://localhost`.

Do not add `http://localhost` or `https://localhost` as a Google Cloud OAuth redirect URI. Google’s redirect URI is Neon’s callback (`.../neondb/auth/callback/google`). After Google, Neon returns to the Vercel return page, and that page opens the app. `https://localhost` belongs on Neon Auth trusted origins so the APK can start sign-in and exchange the verifier.

Civic is deliberately map-free. Users choose a location by searching for a city, neighbourhood, street or landmark, or by explicitly using GPS. The selected nearby-search location is saved locally. Do not reintroduce Leaflet, map canvases, map tiles or the `/api/map-tile` proxy.

### After a real session

`getSession()` must return a user. Civic paints the name instead of Guest, shows Sign out, and can call owner RPCs (`directory_my_profile`, `directory_save_profile`) and Data API queries with the JWT. Image uploads go through `/api/civic-image-upload`, which verifies that JWT. Moderators are not auto-created: emails live in `directory_admin_email_allowlist` on Neon, plus `directory_admins`.

## Database and backend

SQL lives in `db/migrations/` (001 Civic directory through 008 app bug reports). Apply in order on production and on the isolated QA branch.

Public reads use public views, not base tables. Writes go through security-definer RPCs. RLS uses `auth.user_id()`. Anonymous can search approved listings. Authenticated owners edit only their rows. Moderators use queue and review RPCs.

Civic config, photo upload, work RPCs, health, and in-app reports are Vercel serverless routes in `api/` (`/api/civic-config` and the rest). Location search and reverse geocoding use the same-origin `/api/location-search` route; there is no map-tile route.

Civic API calls are limited to configuration, authenticated uploads/work actions, health and in-app reports. The location picker returns a list of selectable search results and never requests map tiles. The clock, Adhan and APK update check do not use these functions (updates read GitHub `version.json`).

Set server-only variables on the Vercel project:

- Production: `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`, `NEON_DATA_API_URL`, `DATABASE_URL`
- Deploy previews: the matching `NEON_PREVIEW_*` variables so previews never write production
- Optional photos: `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT` (server only)

Health is GET-only, rate limited, and fails closed without `DATABASE_URL`.

## Repository layout

```
web/                 Shared app. Vercel outputDirectory.
android/             Capacitor and Kotlin.
desktop/             Electron. desktop/app is generated and gitignored.
api/                 Vercel serverless routes.
db/migrations/       Postgres.
tests/               Node tests. Run npm test.
.github/workflows/   Android and Windows builds.
DOCUMENT.md          This file. The only Markdown file in git.
```

GitHub `main` is the source of the website. Import this repository in Vercel, production branch `main`, output directory `web`, project name `asmaulhusnal` so production is `https://asmaulhusnal.vercel.app`. Copy the Neon and ImageKit variables into Vercel Environment Variables. Add `https://asmaulhusnal.vercel.app` to Neon Auth trusted origins and to Google Cloud authorized JavaScript origins. Do not add `http://localhost` as a Google redirect URI.

APK and Windows Civic calls go to `https://asmaulhusnal.vercel.app/api/...`. Install APK 1.25 or later after this ships.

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
