import tseslint from "typescript-eslint"
import { config as baseConfig } from "@workspace/eslint-config/base"

/** @type {import("eslint").Linter.Config[]} */
export default [
  ...baseConfig,
  // Same TypeScript setup as the apps: the shared config's Babel parser does not see
  // type-only uses, and TypeScript already checks undefined names.
  {
    files: ["**/*.ts"],
    languageOptions: { parser: tseslint.parser },
    plugins: { "@typescript-eslint": tseslint.plugin },
    rules: {
      "no-undef": "off",
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": ["warn", { ignoreRestSiblings: true }],
    },
  },
  {
    files: ["env/env.ts"],
    rules: {
      // Each app loads these from packages/.env, not from the shell env Turborepo reads,
      // so listing them in turbo.json would not change any cache key.
      "turbo/no-undeclared-env-vars": "off",
    },
  },
]
