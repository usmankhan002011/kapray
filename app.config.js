const { getBackend } = require("./config/backend");
const { parseProjectEnv } = require("@expo/env");

module.exports = ({ config }) => {
  const env = { ...parseProjectEnv(__dirname, { silent: true }).env, ...process.env };
  const backend = getBackend(env);
  const addGeneratedScheme = env.EAS_BUILD_PROFILE
    ? env.EAS_BUILD_PROFILE === "development"
    : env.NODE_ENV !== "production";
  const plugins = [
    ...config.plugins,
    ["expo-dev-client", { addGeneratedScheme }],
  ];
  const iosUrlScheme = env.GOOGLE_IOS_URL_SCHEME;
  if (iosUrlScheme) {
    plugins.push(["@react-native-google-signin/google-signin", { iosUrlScheme }]);
  }
  return { ...config, plugins, extra: { ...config.extra, backend } };
};
