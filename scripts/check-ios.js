// Run after Expo prebuild and pod installation on a Mac.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { existsSync } = require("node:fs");
const path = require("node:path");
const { expo } = require("../app.json");
const { checkIosMetadata } = require("../config/ios");

function plist(file) {
  return JSON.parse(execFileSync("plutil", ["-convert", "json", "-o", "-", file], { encoding: "utf8" }));
}

function checkSimulatorBuild() {
  assert.equal(process.platform, "darwin", "Run this check on a Mac with Xcode 26.4 or later.");
  const root = path.resolve(__dirname, "..");
  const workspace = path.join(root, "ios", "Kapray.xcworkspace");
  assert.ok(existsSync(workspace), "Run npx expo prebuild --platform ios --npm first.");
  const version = execFileSync("xcodebuild", ["-version"], { encoding: "utf8" });
  const match = /^Xcode (\d+)(?:\.(\d+))?/m.exec(version);
  assert.ok(match && (+match[1] > 26 || (+match[1] === 26 && +match[2] >= 4)),
    "Select Xcode 26.4 or later with xcode-select.");

  const output = path.join(root, "artifacts", "ios-simulator");
  execFileSync("xcodebuild", [
    "-workspace", workspace, "-scheme", "Kapray", "-configuration", "Release",
    "-destination", "generic/platform=iOS Simulator", "-derivedDataPath", output,
    "CODE_SIGNING_ALLOWED=NO", "build",
  ], {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, APP_ENV: "staging", NODE_ENV: "production", EAS_BUILD_PROFILE: "store-internal" },
  });

  const app = path.join(output, "Build", "Products", "Release-iphonesimulator", "Kapray.app");
  const info = plist(path.join(app, "Info.plist"));
  assert.equal(info.CFBundleIdentifier, expo.ios.bundleIdentifier);
  assert.equal(info.MinimumOSVersion, expo.ios.deploymentTarget);
  assert.equal(info.CFBundleShortVersionString, expo.version);
  assert.equal(info.CFBundleVersion, expo.ios.buildNumber);
  assert.ok(!info.NSLocalNetworkUsageDescription && !info.NSBonjourServices?.includes("_expo._tcp"),
    "Development network discovery found in release");
  checkIosMetadata(info, plist(path.join(app, "PrivacyInfo.xcprivacy")));
  console.log("Verified the unsigned Kapray simulator build at " + app);
}

try {
  checkSimulatorBuild();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
