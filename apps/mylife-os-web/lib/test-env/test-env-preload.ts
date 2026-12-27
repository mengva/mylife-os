import { existsSync, readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { parse } from "dotenv"

/**
 * Test environment. `bun test` preloads this file before any test (see bunfig.toml).
 *
 * Bun has already copied the real .env (with secrets such as AUTH_SECRET) into
 * process.env. Every key of the app's env files is replaced here: keys that
 * packages/.env also defines get the shared, non-secret value from there, the
 * rest become "" (NODE_ENV becomes "test"). Only key names are read from the
 * real files; their values are dropped. The other shared values are set too: the
 * shared schemas read them when they load (next.config.js does the same).
 */

const APP_DIR = fileURLToPath(new URL("../../", import.meta.url))
const SHARED_ENV_FILE = fileURLToPath(new URL("../../../../packages/.env", import.meta.url))

/** The files Bun may have loaded for this app. */
const APP_ENV_FILES = [
  ".env",
  ".env.local",
  ".env.test",
  ".env.test.local",
  ".env.development",
  ".env.development.local",
  ".env.production",
  ".env.production.local",
].map((name) => `${APP_DIR}${name}`)

const TEST_ENV: Record<string, string> = { NODE_ENV: "test" }

const keysOf = (file: string): string[] => (existsSync(file) ? Object.keys(parse(readFileSync(file))) : [])

const shared = existsSync(SHARED_ENV_FILE) ? parse(readFileSync(SHARED_ENV_FILE)) : {}

for (const key of new Set([...APP_ENV_FILES.flatMap(keysOf), ...Object.keys(shared), ...Object.keys(TEST_ENV)])) {
  process.env[key] = TEST_ENV[key] ?? shared[key] ?? ""
}
