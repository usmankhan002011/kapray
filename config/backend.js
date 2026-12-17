const STAGING_HOST = "jdjifzchznxeuhzmgqwe.supabase.co";

// Expo embeds "extra" in every native build. Only public client values belong here.
function getBackend(env) {
  const environment =
    env.APP_ENV || (env.NODE_ENV === "production" ? "production" : "staging");
  const url = env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!["staging", "production"].includes(environment)) {
    throw new Error("APP_ENV must be staging or production.");
  }
  if (env.EAS_BUILD_PROFILE === "production" && environment !== "production") {
    throw new Error("The production build profile requires APP_ENV=production.");
  }
  if (!/^https:\/\/[a-z0-9]{20}\.supabase\.co\/?$/i.test(url || "")) {
    throw new Error("Set EXPO_PUBLIC_SUPABASE_URL to your Supabase project URL.");
  }
  if ((new URL(url).hostname === STAGING_HOST) !== (environment === "staging")) {
    throw new Error("The Supabase URL does not match APP_ENV=" + environment + ".");
  }
  if (
    !/^sb_publishable_[A-Za-z0-9_-]+$/.test(publishableKey || "") ||
    publishableKey.includes("REPLACE_WITH")
  ) {
    throw new Error("EXPO_PUBLIC_SUPABASE_ANON_KEY must be a Supabase publishable key.");
  }
  return { environment, url, publishableKey };
}

module.exports = { getBackend };
