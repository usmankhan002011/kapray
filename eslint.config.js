const { defineConfig, globalIgnores } = require("eslint/config");
const expo = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expo,
  {
    files: ["app.config.js", "config/*.js", "scripts/*.js", "*.config.js"],
    languageOptions: {
      sourceType: "commonjs",
      globals: { __dirname: "readonly" },
    },
  },
  globalIgnores([
    ".expo/**",
    "android/**",
    "ios/**",
    "artifacts/**",
    "dist/**",
    "temp/**",
    "storage-migration/**",
    "supabase/functions/**",
    "utils/supabase/backups/**",
  ]),
]);
