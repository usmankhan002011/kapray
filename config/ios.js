const assert = require("node:assert/strict");
const { expo } = require("../app.json");

function checkIosMetadata(info, privacy) {
  assert.equal(info.CFBundleDisplayName, expo.name);
  const schemes = info.CFBundleURLTypes.flatMap((entry) => entry.CFBundleURLSchemes);
  assert.ok(schemes.includes(expo.scheme), "Missing Kapray deep links");
  assert.ok(schemes.includes(expo.ios.bundleIdentifier), "Missing app ID scheme");
  assert.ok(!schemes.includes("exp+" + expo.slug), "Development URL in release");
  for (const key of ["NSPhotoLibraryUsageDescription", "NSLocationWhenInUseUsageDescription"]) {
    assert.ok(info[key]?.trim(), "Missing " + key);
  }
  for (const key of [
    "NSCameraUsageDescription", "NSMicrophoneUsageDescription", "NSMotionUsageDescription",
    "NSLocationAlwaysUsageDescription", "NSLocationAlwaysAndWhenInUseUsageDescription",
    "NSUserTrackingUsageDescription",
  ]) {
    assert.ok(!(key in info), "Unexpected permission " + key);
  }
  assert.ok(!info.UIBackgroundModes?.includes("location"), "Unexpected background location");

  // CocoaPods merges additional SDK declarations into the app manifest.
  for (const [category, reason] of Object.entries({
    FileTimestamp: "C617.1",
    UserDefaults: "CA92.1",
    SystemBootTime: "35F9.1",
  })) {
    assert.ok(privacy.NSPrivacyAccessedAPITypes.some((entry) =>
      entry.NSPrivacyAccessedAPIType === "NSPrivacyAccessedAPICategory" + category &&
      entry.NSPrivacyAccessedAPITypeReasons.includes(reason)
    ), "Missing privacy reason for " + category);
  }
}

module.exports = { checkIosMetadata };
