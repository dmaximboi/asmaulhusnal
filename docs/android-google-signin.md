# Android Civic Google sign-in

Civic uses two different sign-in paths:

- The website uses Neon Auth's Google OAuth redirect flow and returns to the current Civic page.
- The Android APK uses Google Credential Manager to obtain a Google ID token, then exchanges that token directly with Neon Auth using `signInWithIdToken`.

The Android path does **not** use a browser redirect URI or an Android deep-link callback. Adding a redirect URL to Google Cloud is not the fix for this native flow.

## Verified application configuration

- Android application ID: `online.digital26.asmaclock`
- Capacitor WebView origin: `https://localhost`
- Neon Auth Google provider: configured with the same Web OAuth client ID used by Civic.
- Neon Auth trusted origins include `https://localhost` and the production website.
- The Android activity registers `GoogleCredentialPlugin`.

## Google Cloud Console checks

The Google Cloud project that owns Civic's Web OAuth client must also contain an **Android OAuth client** with:

- Package name: `online.digital26.asmaclock`
- SHA-1 signing certificate fingerprint for the current GitHub-signed APK:
  `0D:BB:4B:B8:F7:66:0A:D5:87:B2:3D:35:54:C2:1C:E8:C1:EE:70:B7`

The Android release workflow also prints this fingerprint on every build. If the app is distributed through Google Play App Signing, register the Play App Signing certificate SHA-1 as an additional Android OAuth client fingerprint.

If the app is distributed through Google Play App Signing, also register the Play App Signing certificate SHA-1. The upload/release certificate and Play app-signing certificate can differ.

Keep the Web OAuth client ID in Neon Auth's Google provider configuration. Do not replace it with the Android OAuth client ID. The Android plugin passes the Web client ID as the server audience when requesting the Google ID token.

## Diagnosing a failed sign-in

The app now reports the native credential or Neon session error instead of silently returning to Guest. Typical causes:

- Google Credential Manager reports a developer configuration error: verify package name and SHA-1 in the Android OAuth client.
- Neon rejects the ID token: verify the Google Web client ID matches the Neon Auth provider's configured client ID.
- Neon rejects the request origin: verify `https://localhost` remains in Neon Auth trusted origins.

Never add a client secret to the APK or web bundle. The Google client secret remains server-side in Neon Auth.
