import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { WEB_DIR, webEnv } from "./env"
import { run } from "./run"

// Next.js writes the build folder's name into this (git-ignored) file: put the developer's back.
const nextEnvFile = resolve(WEB_DIR, "next-env.d.ts")
const before = existsSync(nextEnvFile) ? readFileSync(nextEnvFile) : null

const exitCode = await run(["bun", "--no-env-file", "run", "build"], WEB_DIR, webEnv())
if (before) writeFileSync(nextEnvFile, before)
process.exit(exitCode)
