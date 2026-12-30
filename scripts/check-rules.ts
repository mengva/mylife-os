// Checks what typecheck, lint and tests cannot see: `bun run check:rules`
//
// 1. Documents: a file, link, command or test they name does not exist.
// 2. Web app: a fixed color instead of a color of the palette.
//
// It only reports and always ends well. With --strict it fails when it finds something.
// It reads files, changes nothing, and needs no package and no settings.

import { execFileSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { dirname, join, normalize, resolve } from "node:path"

interface Problem {
  file: string
  line: number
  message: string
}

process.chdir(resolve(import.meta.dirname, ".."))

// Also files that are new and not committed yet, but nothing that Git ignores.
const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" })
  .split("\0")
  .filter((file) => file !== "" && existsSync(file))
const read = (file: string) => readFileSync(file, "utf8")
const problems: Problem[] = []

// ---------------------------------------------------------------- documents

/** Documents in the archive are kept as they were. */
const documents = files.filter((file) => file.endsWith(".md") && !file.startsWith("docs/archive/"))

/** Every file and folder, also by the end of its path: "util.session.ts", "auth/rest/auth.router.ts". */
const known = new Set<string>()
for (const file of files) {
  const parts = file.split("/")
  for (let end = parts.length; end > 0; end--) {
    for (let start = 0; start < end; start++) known.add(parts.slice(start, end).join("/"))
  }
}

/** Settings, builds and caches: named in documents, but Git ignores them. */
const IGNORED_BY_GIT = /(^|\/)(\.env|\.next|\.next-e2e|dist)(\/|$)/
/** Named on purpose, although there is no such file. */
const NO_SUCH_FILE = new Set([
  "package-lock.json", // DECISIONS.md: the file that was removed
  "interface.ts", // FRONTEND-STRUCTURE.md: a name not to use
])

const FILE_ENDING = /\.(tsx?|jsx?|mjs|json|md|mdc|prisma|ya?ml|css|sql|toml|sh)$/
const PROJECT_FOLDER = /^(apps|packages|docs|scripts|\.github|\.clinerules)\//
/** Words that stand for something, code, or an import name instead of a path. */
const NOT_A_PATH = /[<>*{}$|\s,;="']|\.\.\.|^[@/~]|^\.\.?\/|^\.[\w.]+$/

const commands = new Set(
  files
    .filter((file) => file.endsWith("package.json"))
    .flatMap((file) => Object.keys((JSON.parse(read(file)) as { scripts?: Record<string, string> }).scripts ?? {}))
)

/** In a test file `"` can be written as `\"`. */
const testCode = files
  .filter((file) => /\.(test|spec)\.tsx?$/.test(file))
  .map((file) => read(file).replace(/\\(["'`])/g, "$1"))
  .join("\n")

for (const file of documents) {
  read(file).split("\n").forEach((text, index) => {
    const report = (message: string) => problems.push({ file, line: index + 1, message })

    for (const [, target = ""] of text.matchAll(/\]\((?!https?:|mailto:|#)([^)#\s]+)/g)) {
      if (!existsSync(normalize(join(dirname(file), target)))) report(`the link "${target}" leads nowhere`)
    }
    for (const [, code = ""] of text.matchAll(/`([^`]+)`/g)) {
      const path = code.replace(/:\d+(-\d+)?$/, "").replace(/\/$/, "")
      if (NOT_A_PATH.test(path) || !(FILE_ENDING.test(path) || PROJECT_FOLDER.test(path))) continue
      if (!known.has(path) && !IGNORED_BY_GIT.test(path) && !NO_SUCH_FILE.has(path)) report(`"${code}" does not exist`)
    }
    for (const [, name = ""] of text.matchAll(/\bbun run ([a-z][\w:-]*)(?![\w/.]*\/)/g)) {
      if (!commands.has(name)) report(`the command "bun run ${name}" does not exist`)
    }
    // A rule of a specification: | 12 | Rule | "name of the test" |
    if (file.startsWith("docs/features/") && /^\| \d+ \|/.test(text)) {
      for (const [, name = ""] of (text.split("|").at(-2) ?? "").matchAll(/"([^"]+)"/g)) {
        if (!testCode.includes(name)) report(`no test has the name "${name}"`)
      }
    }
  })
}

// ---------------------------------------------------------------- fixed colors

/**
 * Lines with a fixed color on 2026-12-29 (docs/ui/DYNAMIC-PALETTE-THEME.md, "Known issues").
 * Only make a number smaller, or ask for approval first.
 */
const KNOWN_COLORS: Record<string, number> = {
  "apps/mylife-os-web/components/common/error-page.tsx": 1,
  "apps/mylife-os-web/components/common/not-found.tsx": 2,
  "apps/mylife-os-web/components/layout/mobile-menu.tsx": 1,
  "apps/mylife-os-web/components/layout/app-sidebar.tsx": 10,
  "apps/mylife-os-web/components/layout/app-topbar.tsx": 1,
  "apps/mylife-os-web/features/auth/login/components/login-form.tsx": 1,
}

const NAMED =
  "red|green|blue|amber|yellow|orange|gray|slate|zinc|neutral|stone|emerald|rose|pink|purple|indigo|sky|teal|cyan|violet|lime|fuchsia|white|black"
const FIXED_COLOR = new RegExp(
  [
    `\\b(bg|text|border(-[trblxyse])?|ring|fill|stroke|from|to|via|shadow|outline|divide|decoration|accent|caret|placeholder)-(${NAMED})(-\\d+)?\\b`,
    // "#fff" or [#3A2A15], not a link to "#top" or a number like "#45".
    `["'\`\\[:( ]#([0-9a-f]{8}|[0-9a-f]{6}|(?=[0-9a-f]*[a-f])[0-9a-f]{3,4})\\b`,
    // The numbers themselves: rgb(0 0 0). Not rgb(var(--p-...)).
    `\\b(rgba?|hsla?|oklch)\\(\\s*[\\d.]`,
  ].join("|"),
  "i"
)
const COMMENT = /^\s*(\/\/|\*|\/\*|\{\/\*)/

let knownColors = 0
for (const file of files) {
  if (!/^apps\/mylife-os-web\/(app|features|components)\/.*\.tsx$/.test(file)) continue
  const found = read(file)
    .split("\n")
    .flatMap((text, index) => (!COMMENT.test(text) && FIXED_COLOR.test(text) ? [{ line: index + 1, color: FIXED_COLOR.exec(text)?.[0].trim() ?? "" }] : []))
  const allowed = KNOWN_COLORS[file] ?? 0
  if (found.length <= allowed) {
    knownColors += found.length
    if (found.length < allowed) {
      problems.push({ file, line: 1, message: `has ${found.length} fixed colors, no longer ${allowed}: correct KNOWN_COLORS in scripts/check-rules.ts` })
    }
    continue
  }
  // Which of them is new cannot be told from the number, so all are shown.
  for (const { line, color } of found) {
    problems.push({ file, line, message: `fixed color ${color} (${found.length} lines here, ${allowed} known): use a color of the palette` })
  }
}

// ---------------------------------------------------------------- report

for (const { file, line, message } of problems) {
  // GitHub shows this form next to the line in a pull request.
  console.log(process.env.GITHUB_ACTIONS ? `::warning file=${file},line=${line}::${message}` : `${file}:${line}  ${message}`)
}
console.log(
  `${problems.length} problem(s) in ${documents.length} documents and the colors of the web app. ${knownColors} fixed colors are known and not counted.`
)
if (process.argv.includes("--strict") && problems.length > 0) process.exitCode = 1
