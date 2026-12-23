import tseslint from "typescript-eslint"
import { nextJsConfig } from "@workspace/eslint-config/next-js"

/** @type {import("eslint").Linter.Config} */
export default [
  ...nextJsConfig,
  // ESLint 10 does not select TypeScript files by default in flat config.
  // Include them so the auth client and browser crypto code are linted too.
  // TypeScript files use the typescript-eslint parser: the shared config's Babel parser
  // does not see type-only uses (e.g. `Record<Locale, string>`), so the core
  // no-unused-vars rule reported those imports as unused.
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { "@typescript-eslint": tseslint.plugin },
    rules: {
      "no-undef": "off",
      "no-unused-vars": "off",
      // ignoreRestSiblings: `{ asChild: _asChild, ...props }` drops a prop on purpose.
      "@typescript-eslint/no-unused-vars": ["warn", { ignoreRestSiblings: true }],
    },
  },
]
