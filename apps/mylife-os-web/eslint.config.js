import tseslint from "typescript-eslint"
import { nextJsConfig } from "@workspace/eslint-config/next-js"

// The borders of docs/architecture/FRONTEND-STRUCTURE.md, section 6.
const SERVER_CODE = {
  group: ["@/server/*", "**/mylife-os-server/**"],
  allowTypeImports: true,
  message: "Only types: server code must not reach the browser.",
}
const INSIDE_A_FEATURE = {
  group: ["@/features/*/*/*"],
  message: "Import from the index.ts of the feature (@/features/<module>/<feature>), and export it there when it is missing.",
}
const ANY_FEATURE = {
  group: ["@/features/*"],
  message: "Shared code must not depend on a feature. Move what both need to lib/ or components/.",
}
const ROUTES = { group: ["@/app/*"], message: "app/ holds only routes. Nothing imports from it." }
const allowOnly = (...patterns) => ({ "@typescript-eslint/no-restricted-imports": ["error", { patterns }] })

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
      ...allowOnly(SERVER_CODE, INSIDE_A_FEATURE, ROUTES),
    },
  },
  {
    // components/layout puts the app together, so it may use features.
    files: ["lib/**/*.{ts,tsx}", "hooks/**/*.{ts,tsx}", "config/**/*.{ts,tsx}", "components/**/*.{ts,tsx}"],
    ignores: ["components/layout/**"],
    rules: allowOnly(SERVER_CODE, ANY_FEATURE, ROUTES),
  },
]
