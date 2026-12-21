# Civic and Premium Adhan operations

This document is the operational contract for Civic and the premium Adhan library. It distinguishes shipped behaviour from provider-dependent or device-dependent work that must still be verified.

## Civic public and private information

### Public when a profile is approved

- Display name, gender, profile picture and service descriptions.
- Required contact phone number and WhatsApp number.
- Public social profile links.
- City/town and neighbourhood or environment name.
- Public service listings and approved work posts.

The Civic profile migration sets existing non-empty phone numbers to public, and new or resubmitted profiles also set phone visibility to public. Profiles without a phone number are excluded from the public directory until the owner supplies one.

### Private

- Verified account email and authentication identity.
- Exact GPS coordinates and private address.
- Authentication tokens, provider credentials and billing identifiers.
- Bug-report diagnostics are visible to administrators, not public visitors.

The public directory view must not expose exact GPS coordinates, private address, email, tokens or payment data. The location displayed on a work card is an approximate area. Distance is calculated for the viewer only when the viewer has granted location permission.

## Work posts

- Browsing approved work posts is public and does not require sign-in.
- Creating a work post requires a verified signed-in Civic account.
- One approved active work post is allowed per account. The database creation function checks this under a per-user advisory lock.
- The owner may edit an approved work post only during the first 60 minutes after its original creation time. The API and PostgreSQL function both enforce this deadline; changing browser state cannot extend it.
- After the deadline, the owner cannot edit the post. Administrators retain moderation and deletion authority.
- The card presents the worker identity, approximate area/distance, Job 1, an additional approved service as Job 2 when available, phone and supported social links.
- An administrator may remove a Civic profile and its Civic content. This is not the same as deleting the person's Neon Auth login. Full identity deletion requires the supported Neon Auth administrative account-deletion flow and is not claimed by the Civic removal action.

## Location collection

- The profile form asks whether the current device location is the user's work location.
- If yes, the app requests location permission, reverse-geocodes the coordinates and asks the user to confirm the environment/neighbourhood name.
- If no, the user searches for a different address or landmark using OpenStreetMap geocoding and selects a recognised result.
- The app does not require manual city selection. City/town is derived from the selected geocoding result.
- No map tiles are required for this workflow.
- Exact coordinates and private address are stored separately from public profile fields.

## App bug reports

- Bug reports are stored in the app-report database queue and reviewed in the Civic admin portal.
- They do not create GitHub issues.
- Reports may include platform, app build, manufacturer/model when the native Android plugin supplies it, OS version, browser/WebView user agent, screen dimensions, locale and time zone.
- Device diagnostics are bounded and sanitised. Passwords, access tokens, exact GPS coordinates and authentication secrets must never be collected.
- Administrators can mark reports reviewed or dismiss them.

## Admin workspace

The browser admin portal provides the moderation queue, listing reports, user directory, work-post directory, app bug reports and analytics. The preview database must have the Civic admin migrations applied before these RPCs are available.

- Administrators can inspect and delete work posts.
- Administrators can suspend, restore or remove Civic profiles.
- Listing/report moderation actions are audit-logged.
- Analytics are computed from the admin RPCs; they are not fabricated client-side counters.
- The in-app admin view is retained for Android. Browser administrators are routed to the full review portal.

## Premium Adhan library

### Source and access

- The eight master recordings are stored in the private Neon Object Storage bucket `asma-premium-adhan`.
- The application does not bundle the master recordings in the APK or Windows installer.
- The catalogue displays the friendly names Adhan 1 through Adhan 8; the original Neon object keys remain unchanged.
- A free preview is available without a subscription and is capped by the preview endpoint. The player stops at 40 seconds.
- Full downloads require a valid Neon Auth bearer token and a submitted email that exactly matches the verified email on the signed-in Civic account.
- The account must have a Civic profile and one of: an active subscription, an unexpired trial, or a payment-grace period no longer than three days.
- Unknown, unverified, mismatched and ineligible accounts all receive the same `email rejected` response. Do not reveal whether an email has an account or subscription.
- The server streams the object from private Neon storage; it does not return a permanent public object URL.
- Storage credentials are read-only and server-side only. Never put them in browser code, local storage, the APK or the Windows package.

### Local application storage and prayer assignment

- Android downloads are copied to the application's private files directory, not the public Downloads folder.
- Windows and browser/PWA downloads are saved in the app's IndexedDB store.
- Each prayer (Fajr, Dhuhr, Asr, Maghrib and Isha) has its own recording selection.
- Any downloaded Adhan 1–8 can be assigned to any prayer; the same recording can be used for multiple prayers.
- Android native alarm playback reads the prayer-specific selection and falls back to the existing bundled Adhan if a premium file is unavailable.
- The existing My Adhan custom-file slot remains supported.
- A newly built APK is required before the new native private-file and per-prayer playback methods exist on installed devices.

## Bachs billing

- Civic subscriptions are USD 2/month and are activated or changed only by verified Bachs webhooks.
- The browser return URL never grants subscription access.
- Checkout uses the server-side recurring product ID and signed-in account email.
- Webhook V2 signatures are checked against the raw body and event IDs are deduplicated.
- Production credentials must never be used for sandbox testing.
- The preview environment must have a Bachs sandbox API key, sandbox monthly product ID and sandbox webhook secret before an end-to-end checkout can be verified.
- No real payment was initiated as part of this implementation work. Do not describe Bachs as fully verified until a sandbox checkout, webhook activation, failed-payment grace and cancellation test pass.

## What is not promised

- Full Neon Auth identity deletion from the Civic admin page.
- A production Bachs payment test without sandbox credentials.
- A claim that Android playback is verified on every phone model before the new APK is built and tested.
- Exact street-level public locations or public GPS coordinates.
- Permanent public URLs for premium recordings.
- A working preview deployment while Vercel's deployment quota is blocking new builds.

## Required release checks

1. Apply migrations 017 and 018 to the target database after preview verification.
2. Run Civic API, app-report, admin analytics and SQL smoke tests.
3. Build the Android APK and Windows installer.
4. Test a premium preview, an ineligible email, an eligible subscription email, internal download, offline playback and all five prayer assignments.
5. Test the scheduler after reboot and after a time-zone/location update.
6. Complete Bachs sandbox checkout, webhook, past-due grace and cancellation tests.
7. Confirm the Vercel deployment is READY before announcing a release.
