/**
 * Local equivalent of `react/jsx-uses-vars` (eslint-plugin-react is not installed).
 *
 * ESLint's core `no-unused-vars` does not see JSX usage such as `<LogOut />`,
 * so components imported only for JSX were reported as unused. This rule marks
 * the JSX element name (`<Name />`, `<Name.Sub />`) as used.
 *
 * @type {import("eslint").ESLint.Plugin}
 */
export const jsxUsesVarsPlugin = {
  rules: {
    "jsx-uses-vars": {
      meta: {
        type: "problem",
        docs: { description: "Mark variables used in JSX as used" },
        schema: [],
      },
      create(context) {
        const sourceCode = context.sourceCode

        return {
          JSXOpeningElement(node) {
            let name = node.name
            // <Foo.Bar.Baz /> -> Foo
            while (name.type === "JSXMemberExpression") {
              name = name.object
            }
            // <Foo /> (identifier) — lowercase names are DOM elements, skip them
            if (name.type === "JSXIdentifier" && !/^[a-z]/.test(name.name)) {
              sourceCode.markVariableAsUsed(name.name, node)
            }
          },
        }
      },
    },
  },
}

/** Flat-config block that enables the rule. */
export const jsxUsesVarsConfig = {
  plugins: { "local-react": jsxUsesVarsPlugin },
  rules: { "local-react/jsx-uses-vars": "error" },
}
