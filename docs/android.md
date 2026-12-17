# Kapray Android builds

The Play listing belongs to ANKUK DEVELOPERS LLP. The package is `com.ankukdevelopers.kapray`, the main deep link scheme is `kapray://`, and the existing EAS project is linked by its original slug and project ID.

| EAS profile | EAS environment | Backend | Use |
| --- | --- | --- | --- |
| development | development | staging | development client |
| preview | preview | staging | internal installation |
| store-internal | preview | staging | internal store testing only |
| production | production | production | future public builds |

Keep the two public Supabase variables in sync with `.env.example`. The EAS production variables still refer to staging. Replace both values after creating the production project. Run `npm run test:config` to check the environment rules and Expo configuration.

## Rebuild the internal bundle on this Windows account

Use Node 22.13 or newer in the Node 22 series, JDK 17, Android SDK Platform 37 (`platforms/android-37.0`), Build Tools 37.0.0, CMake 4.1.2 and NDK 27.1.12297006. Run `npm ci` from the project root. Expo SDK 58 compiles against API 37 and targets API 36.

This repository tracks the Android project. When changing app configuration, update the matching native settings manually. Keep the version name and code in `app.json` and `android/app/build.gradle` synchronized. Increase the code above all Play uploads before each new upload. Remote EAS version counters are independent of local uploads.

Use the checked-in Gradle 9.4.1 wrapper. React Native 0.88 supplies the Android Gradle plugin and NDK defaults and enables flexible page sizes. Keep `expo.useLegacyPackaging=false`. For local validation, place [bundletool](https://github.com/google/bundletool/releases/tag/1.18.3) in `artifacts/bundletool-all-1.18.3.jar`, or pass `-BundleTool` with the JAR path. Set `ANDROID_HOME` to the SDK directory.

```powershell
$env:APP_ENV = 'staging'
$env:NODE_ENV = 'production'
Push-Location android
try {
    .\gradlew.bat :app:bundleRelease --max-workers=3 --no-parallel
    if ($LASTEXITCODE) { throw 'Bundle build failed' }
} finally { Pop-Location }
.\scripts\check-android.ps1
```

The check validates the unsigned AAB, SDK levels, deep links, permissions, 16 KB bundle setting and each 64-bit native library. Follow [Android's 16 KB testing guide](https://developer.android.com/guide/practices/page-sizes) when changing native dependencies. Verify generated APKs with `zipalign -c -P 16 4`. On the test emulator confirm `adb shell getconf PAGE_SIZE` returns `16384`, then test launch and `kapray://orders/track`. Check selecting and cancelling media without broad storage permissions, and granting and denying foreground location.

## When preparing an internal upload

Run `.\scripts\sign-android.ps1 -Environment staging` only when preparing the upload. It checks the embedded app ID and environment, signs the bundle with the Kapray upload key and verifies the result. Use the signed file from `artifacts` for the Kapray **internal testing** track. Never promote the staging bundle to production.

## Upload key

Google Play manages the app signing key. The separate upload key lives in `%USERPROFILE%\.android\kapray\upload.p12`, alias `kapray-upload`. The password file `upload.dpapi` can be decrypted by the originating Windows user on this machine. The public certificate is `upload-certificate.pem`. Back up the keystore and the password in secure, separate storage before changing computers. A copy of the DPAPI file alone is insufficient for migration.

Use the same upload key for future builds, including any future EAS Android store builds. Configure the matching credential through EAS Credentials before building there. Keep keys and passwords out of Git and chat. See [Android app signing](https://developer.android.com/studio/publish/app-signing) for the upload-key reset procedure.
