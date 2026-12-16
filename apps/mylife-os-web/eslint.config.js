import { nextJsConfig } from "@workspace/eslint-config/next-js"

/** @type {import("eslint").Linter.Config} */
export default [
  ...nextJsConfig,
  // ESLint 10 does not select TypeScript files by default in flat config.
  // Include them so the auth client and browser crypto code are linted too.
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: {
        babelOptions: {
          parserOpts: { plugins: ["jsx"] },
        },
      },
    },
    rules: { "no-undef": "off" },
  },
]
