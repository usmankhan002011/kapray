const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { test } = require("node:test");
const { checkIosMetadata } = require("./ios");

// Introspect Expo's plugins using a local fixture. No account access is needed.
const config = JSON.parse(execFileSync(process.execPath, [
  require.resolve("expo/bin/cli"), "config", "--type", "introspect", "--json",
], {
  encoding: "utf8",
  env: {
    ...process.env,
    NODE_ENV: "production",
    APP_ENV: "staging",
    EAS_BUILD_PROFILE: "store-internal",
    EXPO_PUBLIC_SUPABASE_URL: "https://jdjifzchznxeuhzmgqwe.supabase.co",
    EXPO_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_test",
  },
}));

test("iOS targets 16.4 and configures only the intended app permissions", () => {
  const { infoPlist, podfileProperties } = config._internal.modResults.ios;
  assert.equal(config.ios.bundleIdentifier, "com.ankukdevelopers.kapray");
  assert.equal(podfileProperties["ios.deploymentTarget"], "16.4");
  assert.notEqual(podfileProperties["apple.privacyManifestAggregationEnabled"], "false");
  checkIosMetadata(infoPlist, config.ios.privacyManifests);
});

test("Android keeps the same app ID and blocks direct capture and storage access", () => {
  assert.equal(config.android.package, config.ios.bundleIdentifier);
  assert.equal(config.android.allowBackup, false);
  for (const permission of ["CAMERA", "RECORD_AUDIO", "READ_EXTERNAL_STORAGE", "WRITE_EXTERNAL_STORAGE"]) {
    assert.ok(config.android.blockedPermissions.includes("android.permission." + permission), permission);
  }
});
