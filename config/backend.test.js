const assert = require("node:assert/strict");
const { test } = require("node:test");
const { getBackend } = require("./backend");
const { build } = require("../eas.json");

const staging = {
  EXPO_PUBLIC_SUPABASE_URL: "https://jdjifzchznxeuhzmgqwe.supabase.co",
  EXPO_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_test",
};
const other = { ...staging, EXPO_PUBLIC_SUPABASE_URL: "https://abcdefghijklmnopqrst.supabase.co" };

test("a store build must explicitly opt into staging", () => {
  const env = { ...staging, NODE_ENV: "production" };
  assert.throws(() => getBackend(env), /URL does not match/);
  assert.equal(getBackend({ ...env, ...build["store-internal"].env }).environment, "staging");
});

test("production cannot use the staging project or a staging override", () => {
  const env = { ...staging, ...build.production.env, EAS_BUILD_PROFILE: "production" };
  assert.throws(() => getBackend(env), /URL does not match/);
  assert.throws(() => getBackend({ ...env, APP_ENV: "staging" }), /requires APP_ENV/);
  assert.equal(getBackend({ ...env, ...other }).environment, "production");
});

test("development and preview only accept the staging project", () => {
  for (const profile of [build.development, build.preview]) {
    assert.throws(() => getBackend({ ...other, ...profile.env }), /URL does not match/);
    assert.equal(getBackend({ ...staging, ...profile.env }).environment, "staging");
  }
});

test("invalid configuration and privileged keys fail before bundling", () => {
  for (const key of ["", "sb_secret_test", "sb_publishable_REPLACE_WITH_KEY", "eyJ.test"]) {
    assert.throws(() => getBackend({ ...staging, EXPO_PUBLIC_SUPABASE_ANON_KEY: key }));
  }
  assert.throws(() => getBackend({ ...staging, APP_ENV: "prod" }));
  assert.throws(() => getBackend({ ...staging, EXPO_PUBLIC_SUPABASE_URL: "http://example.com" }));
});
