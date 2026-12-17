# Kapray on a Mac

The app name is **Kapray**. The first local build is **0.0.1 (1)**. The existing Expo project uses the internal slug `clothing-app`. You can run the simulator checks before registering the app with Apple.

## Test against staging

1. Install Node 22.13 or newer in the Node 22 series, CocoaPods and Xcode 26.4 or later. Open Xcode once to install its components. [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/) supports iOS 16.4 and later. Use a simulator or phone on a supported version.
2. From the project root, install the locked dependencies and set up local configuration. Keep an existing `.env.local` if already configured.

   ```sh
   npm ci
   cp -n .env.example .env.local
   ```

3. In `.env.local`, replace the example key with the **publishable** key for **Kapray staging** from Supabase → Project Settings → API Keys. Keep `APP_ENV=staging`. Never put a secret or service role key in the app.
4. Run the checks and generate the iOS project. The source ZIP contains the Expo configuration. Expo creates `ios/` locally and installs the pods.

   ```sh
   npm run test:config
   npm run typecheck
   npm test -- --runInBand
   npx expo prebuild --platform ios --npm
   npm run check:ios
   ```

   The last command uses Xcode to compile an unsigned Release simulator app against staging. It verifies the app ID, version, deployment target, deep links, permissions and required API reasons in the built app. It does not install, sign or upload anything.

5. Run the app in the simulator and check the order tracking route in a second terminal once Metro starts.

   ```sh
   npx expo run:ios
   ```

   ```sh
   xcrun simctl openurl booted 'kapray://orders/track'
   ```

6. Test launch, sign-in and the shop address with location both allowed and denied. Try selecting and cancelling images and videos with limited photo access on iPhone and iPad. The system picker handles selected files. Kapray does not require full library access, camera, microphone or background location. Expo uses local network discovery for development builds.

## Privacy and native integrations

The minimum iOS version is set by `ios.deploymentTarget` in `app.json`. The [privacy manifest](https://docs.expo.dev/guides/apple-privacy/) records the React Native reasons for app file timestamps, user defaults and elapsed time. CocoaPods aggregates the installed libraries' declarations. Keep aggregation enabled. In Xcode Organizer generate the privacy report from the archive and review SDK declarations and Kapray's actual collection and sharing before completing App Store Connect privacy answers.

Google sign-in is currently unused. To enable it later, create an iOS OAuth client for this bundle ID, configure its reversed client ID as `GOOGLE_IOS_URL_SCHEME`, wire up sign-in and regenerate the project.

## Sign and archive

For a device or TestFlight, register the explicit bundle ID `com.ankukdevelopers.kapray` in your Apple Developer team. Open the generated workspace with `open ios/Kapray.xcworkspace`. Select the Kapray target, choose your team under **Signing & Capabilities**, and enable automatic signing. Check the bundle ID and increase the build number for every subsequent upload.

For TestFlight, create an iOS app in App Store Connect with the registered ID. Archive with **Any iOS Device** selected, then use Organizer to validate the archive. Review [Apple's submission requirements](https://developer.apple.com/support/upcoming-requirements/), the build environment, privacy report, app privacy answers and export compliance before distributing. The JavaScript export on Windows cannot verify CocoaPods, compilation, device behavior or Apple signing.

For a public build set `APP_ENV=production` and replace **both** Supabase values with the production project's values. Regenerate the app configuration, rebuild and test. The production project is still pending. Keep staging builds internal.
