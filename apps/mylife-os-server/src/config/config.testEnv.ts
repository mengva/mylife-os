import { existsSync, readFileSync } from "node:fs";
import * as path from "node:path";
import { parse } from "dotenv";

/**
 * Test environment. `bun test` preloads this file before any test (see bunfig.toml).
 *
 * Bun has already copied the real .env into process.env, and config.env / config.secureEnv
 * load it again with dotenv, which never overrides a key that is set. So every key of the
 * real env files is replaced here, before anything reads it:
 *   - service settings get the test values below (hosts that cannot resolve);
 *   - keys that packages/.env also defines get the shared, non-secret value from there;
 *   - any other key becomes "", so a secret added to .env later is never used by tests.
 * Only key names are read from the real files; their values are dropped.
 */

const APP_DIR = path.resolve(import.meta.dir, "..", "..");
const SHARED_ENV_FILE = path.resolve(APP_DIR, "..", "..", "packages", ".env");

/** The files Bun and dotenv may have loaded for this app. */
const APP_ENV_FILES = [
    ".env",
    ".env.local",
    ".env.test",
    ".env.test.local",
    ".env.development",
    ".env.development.local",
    ".env.production",
    ".env.production.local",
].map((name) => path.resolve(APP_DIR, name));

// `.invalid` never resolves (RFC 2606) and nothing listens on port 1.
const TEST_ENV: Record<string, string> = {
    NODE_ENV: "test",
    PORT: "8099",
    PROJECT_NAME: "mylife-OS",
    API_ORIGIN: "https://api.mylifeos.test",
    CORS_ORIGIN: "https://app.mylifeos.test",
    TRUST_PROXY: "false",
    API_PREFIX: "/api/v1",
    DATABASE_URL: "postgresql://test:test@127.0.0.1:1/test",
    ALGORITHM: "HS256",
    ACCESS_TOKEN_EXPIRES_IN: "15m",
    USER_SECRET: "test-user-secret-not-used-outside-tests-0000",
    SESSION_SECRET: "test-session-secret-not-used-outside-tests-00",
    SUPABASE_URL: "https://supabase.invalid",
    SUPABASE_JWKS_URL: "https://supabase.invalid/auth/v1/.well-known/jwks.json",
    UPSTASH_REDIS_REST_URL: "https://redis.invalid",
    UPSTASH_REDIS_REST_TOKEN: "test-token",
    EMAIL_ADDRESS: "test@example.test",
    EMAIL_PASSWORD: "test-password",
    CLOUDINARY_URL: "cloudinary://test:test@test",
    CLOUDINARY_NAME: "test-cloud",
    CLOUDINARY_API_KEY: "000000000000000",
    CLOUDINARY_SECRET: "test-cloudinary-secret-not-used-outside-tests",
};

const keysOf = (file: string): string[] => (existsSync(file) ? Object.keys(parse(readFileSync(file))) : []);

const shared = existsSync(SHARED_ENV_FILE) ? parse(readFileSync(SHARED_ENV_FILE)) : {};
const appKeys = new Set([...APP_ENV_FILES.flatMap(keysOf), ...keysOf(process.env.ENV_FILE ?? "")]);

for (const key of new Set([...appKeys, ...Object.keys(TEST_ENV)])) {
    process.env[key] = TEST_ENV[key] ?? shared[key] ?? "";
}
// ENV_FILE would make config.secureEnv load another file: tests use only the values above.
delete process.env.ENV_FILE;
