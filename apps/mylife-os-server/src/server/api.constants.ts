// Loads .env before process.env is read below.
import "@/server/config/config.env";
import { env } from "@/server/config/config.env";

const DEFAULT_API_PREFIX = env("API_PREFIX");

/**
 * Reads API_PREFIX: "/api/v" and a number ("/api/v1/" is the same). Unset, it is /api/v1.
 * Anything else stops the server at startup: outside /api the 1MB body limit would not apply.
 */
export const parseApiPrefix = (value: string | undefined): string => {
    const prefix = (value?.trim() || DEFAULT_API_PREFIX).replace(/\/$/, "");
    if (!/^\/api\/v[1-9]\d*$/.test(prefix)) {
        throw new Error('API_PREFIX must look like "/api/v1"');
    }
    return prefix;
};

/**
 * Where the API lives, with its version. The routes (app.ts) and the sign-in rate limit
 * (middleware.http.rateLimit.ts) both use these paths: a route the limit does not know could
 * be tried 100 times a minute instead of 15 times in 15 minutes.
 *
 * Clients sign the full path of a request, so the web app must call exactly the same path
 * (NEXT_PUBLIC_API_PREFIX).
 */
export const API_PREFIX = parseApiPrefix(DEFAULT_API_PREFIX);
export const TRPC_PATH = `${API_PREFIX}/trpc`;
export const REST_AUTH_PATH = `${API_PREFIX}/auth`;
