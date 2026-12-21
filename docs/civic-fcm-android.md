# Civic Android FCM delivery

Civic keeps browser Web Push and adds native Android delivery through Firebase Cloud Messaging (FCM).

## Server configuration

Set `FIREBASE_SERVICE_ACCOUNT_JSON` in Vercel as a server-side environment variable for the deployment that serves Civic. Store the complete service-account JSON value; never put it in `web/`, the Android assets, or client-side configuration. The API uses the service account to obtain a short-lived OAuth access token and sends messages through the FCM HTTP v1 API.

GitHub Actions dispatches `/api/civic-notifications` every five minutes because Vercel Hobby does not support a per-minute Cron. Set the same random `CIVIC_PUSH_CRON_SECRET` in Vercel and as a GitHub Actions repository secret. Browser delivery continues to use the existing VAPID variables.

## Database migrations

The following migrations were applied to the Neon `Asmaulhusnal` production branch:

1. `011_civic_nearby_push_notifications.sql` — 10 km nearby queue for work and service listings.
2. `012_civic_applicant_management.sql` — applicant status and update tracking.
3. `013_civic_android_fcm_tokens.sql` — private FCM token storage and an independent FCM retry/delivery state.

The migration 011 now creates `directory_work_posts` before installing its notification trigger, so it can run on a fresh Civic database where the API has not yet provisioned that table.

## Android build

From the repository root, install dependencies and sync Capacitor:

```powershell
npm install
npx cap sync android
cd android
.\gradlew.bat assembleDebug
```

The debug APK is written to `android\app\build\outputs\apk\debug\app-debug.apk`.

Install the new APK on a physical Android device, sign in to Civic, open nearby notification settings, select work posts and service listings, then enable notifications. Android 13+ will ask for notification permission. The app registers its FCM token against the signed-in Neon Auth account. Disable notifications to remove the account's registered Android tokens.

## Verification boundary

SQL schema and queue-claim behaviour were verified on a temporary Neon branch, including a synthetic nearby work-post event. The three migrations were then applied to production and the resulting tables/functions were verified. Real Firebase delivery requires the Android CI secret `FIREBASE_ANDROID_GOOGLE_SERVICES_JSON_BASE64`, the rebuilt APK to register a real device token, the Vercel `FIREBASE_SERVICE_ACCOUNT_JSON`, and a successful GitHub Actions dispatch. No live device notification has been claimed as tested.
