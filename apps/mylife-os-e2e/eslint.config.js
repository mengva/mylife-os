import tseslint from "typescript-eslint"
import { config as baseConfig } from "@workspace/eslint-config/base"

/** @type {import("eslint").Linter.Config[]} */
export default [
  { ignores: ["test-results/**", "playwright-report/**"] },
  ...baseConfig,
  // TypeScript files use the typescript-eslint parser, as in the server and web packages.
  {
    files: ["**/*.ts"],
    languageOptions: { parser: tseslint.parser },
    plugins: { "@typescript-eslint": tseslint.plugin },
    rules: {
      "no-undef": "off",
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": ["warn", { ignoreRestSiblings: true }],
      // The env vars here are written for the programs under test; Turborepo caches nothing of it.
      "turbo/no-undeclared-env-vars": "off",
    },
  },
]
