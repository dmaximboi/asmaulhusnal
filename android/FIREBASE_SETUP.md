# Android Firebase configuration

The Firebase Android client configuration is intentionally supplied locally and is
not committed to this repository.

## Configure a local checkout

1. Open the Firebase console and select the `asma-clock` project.
2. Open Project settings → General → Your apps.
3. Select the Android app with package name `online.digital26.asmaclock`.
4. Download a fresh `google-services.json`.
5. Place it at `android/app/google-services.json`.
6. Build the Android app normally.

The file is ignored by Git. Do not force-add it or paste its contents into issues,
pull requests, logs, documentation, or chat.

For GitHub Actions release builds, create a repository Actions secret named
`FIREBASE_ANDROID_GOOGLE_SERVICES_JSON_BASE64`. On a machine with the downloaded
file, create the one-line value with:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("android/app/google-services.json"))
```

Paste that output into the GitHub Actions secret. The Android release workflow
decodes it into `android/app/google-services.json` immediately before the Gradle
build and fails clearly if the secret is missing. Do not print the decoded JSON
in build logs.

## Important security note

This file contains Firebase client configuration, not a Firebase Admin service
account credential. Its API key is shipped with Android clients and cannot be
made secret by hiding the file in Git. Restrict the key in Google Cloud Console
to the Android application (package name and signing certificate SHA-1/SHA-256)
and only the APIs required by the app. Keep Admin SDK service-account keys and
other server credentials exclusively on trusted server infrastructure.

Removing the file from Git does not erase it from previous commits. Review the
GitHub secret-scanning alert and rotate or replace the detected key if Google
Cloud treats it as exposed or if it has broader permissions than intended.
