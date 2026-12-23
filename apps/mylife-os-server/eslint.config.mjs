import tseslint from "typescript-eslint"
import { config as baseConfig } from "@workspace/eslint-config/base"

// .mjs: this package has no "type": "module", and changing that could affect Bun and Prisma.
/** @type {import("eslint").Linter.Config[]} */
export default [
  // Prisma's generated client is not ours to lint.
  { ignores: ["src/generated/**", "dist/**"] },
  ...baseConfig,
  // TypeScript files use the typescript-eslint parser (same as the web app): the shared
  // config's Babel parser does not see type-only uses, so imports used only as types
  // would be reported as unused. TypeScript already checks undefined names.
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
    rules: {
      // This rule keeps Turborepo's cache right for env vars baked into build output.
      // The server reads its env at runtime (nothing is inlined by `bun build`), and the
      // turbo `test` task is not cached, so listing every server env var in turbo.json
      // would add nothing.
      "turbo/no-undeclared-env-vars": "off",
    },
  },
]
