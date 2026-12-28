import { existsSync, readdirSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { parse } from "dotenv"
import { API_PORT, API_URL, DATABASE_URL, FAKES_URL, WEB_DIST_DIR, WEB_PORT, WEB_URL } from "./settings"

const ROOT = resolve(import.meta.dir, "../../..")
export const SERVER_DIR = resolve(ROOT, "apps/mylife-os-server")
export const WEB_DIR = resolve(ROOT, "apps/mylife-os-web")
const SHARED_ENV_FILE = resolve(ROOT, "packages/.env")

/** Settings of the developer's shell that a program needs to run at all. Nothing else is passed on. */
const SYSTEM_KEYS = [
  "PATH", "HOME", "LANG", "TMPDIR", "CI",
  // Windows
  "SYSTEMROOT", "SYSTEMDRIVE", "WINDIR", "COMSPEC", "PATHEXT", "TEMP", "TMP", "USERPROFILE", "APPDATA", "LOCALAPPDATA", "PROGRAMDATA",
]

const readShared = (): Record<string, string> => {
  if (!existsSync(SHARED_ENV_FILE)) throw new Error("packages/.env is missing: the shared settings are needed to run the e2e tests")
  return parse(readFileSync(SHARED_ENV_FILE))
}

/** Names of the settings in the app's real env files. Their values are dropped. */
const realKeys = (appDir: string): string[] =>
  readdirSync(appDir)
    .filter((name) => name.startsWith(".env"))
    .flatMap((name) => Object.keys(parse(readFileSync(resolve(appDir, name)))))

/**
 * The whole environment of a program under test. dotenv and Next.js read the real env files
 * again but never replace a setting that exists, so every name in those files gets a value
 * here: the test's, the shared one, or nothing. No real password or address can be used.
 */
function buildEnv(appDir: string, values: Record<string, string>): Record<string, string> {
  const shared = readShared()
  const system = Object.fromEntries(
    Object.entries(process.env).filter((entry): entry is [string, string] => SYSTEM_KEYS.includes(entry[0].toUpperCase()) && entry[1] !== undefined)
  )
  const blanked = Object.fromEntries(realKeys(appDir).map((key) => [key, ""]))
  return { ...system, ...blanked, ...shared, ...values }
}

/** The server refuses to start without these, although nothing it runs reads them. */
const REQUIRED_BUT_UNUSED = [
  "SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY",
  "UPLOADTHING_TOKEN", "UPLOADTHING_SECRET", "UPLOADTHING_APP_ID",
  "RESEND_API_KEY", "EMAIL", "PASSWORD",
]

export const serverEnv = () =>
  buildEnv(SERVER_DIR, {
    ...Object.fromEntries(REQUIRED_BUT_UNUSED.map((key) => [key, "unused"])),
    // Production would demand https addresses.
    NODE_ENV: "development",
    PORT: String(API_PORT),
    API_ORIGIN: API_URL,
    CORS_ORIGIN: WEB_URL,
    TRUST_PROXY: "false",
    API_PREFIX: "/api/v1",
    PUBLIC_REGISTRATION: "true",
    DATABASE_URL,
    ALGORITHM: "HS256",
    ACCESS_TOKEN_EXPIRES_IN: "15m",
    USER_SECRET: "e2e-user-secret-not-used-outside-tests-0000",
    SESSION_SECRET: "e2e-session-secret-not-used-outside-tests-00",
    UPSTASH_REDIS_REST_URL: FAKES_URL,
    UPSTASH_REDIS_REST_TOKEN: "e2e-token",
    // `.invalid` never resolves (RFC 2606).
    SUPABASE_URL: "https://supabase.invalid",
    SUPABASE_JWKS_URL: "https://supabase.invalid/auth/v1/.well-known/jwks.json",
    EMAIL_ADDRESS: "mylifeos@example.test",
    EMAIL_PASSWORD: "e2e-password",
    CLOUDINARY_URL: "cloudinary://e2e:e2e@e2e",
    CLOUDINARY_NAME: "e2e",
    CLOUDINARY_API_KEY: "000000000000000",
    CLOUDINARY_SECRET: "e2e-cloudinary-secret-not-used-outside-tests",
  })

export const webEnv = () =>
  buildEnv(WEB_DIR, {
    NODE_ENV: "production",
    PORT: String(WEB_PORT),
    NEXT_PUBLIC_API_URL: API_URL,
    NEXT_DIST_DIR: WEB_DIST_DIR,
    NEXT_TELEMETRY_DISABLED: "1",
  })
