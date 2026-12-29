/**
 * Every setting of apps/mylife-os-web/.env, in one place. Only names here, never a value: this file
 * is in Git, .env is not. Each is read when it is asked for, and an empty one counts as not set.
 *
 * Write `process.env.NAME` out in full. Next.js replaces exactly that text in the code for the
 * browser, so `process.env[name]` would be undefined there.
 *
 * Not here: packages/.env (`@workspace/shared/env`), and NEXT_DIST_DIR (next.config.js, e2e tests only).
 */

/**
 * NEXT_PUBLIC_*: put into the browser's code by `next build`, so everyone can read them. Never a
 * secret. A change needs a new build (in development: a restart).
 */
export const publicEnv = {
    /** Address of this site for search engines and shared links, e.g. https://mylifeos.app. Unset: http://localhost:3000. */
    get siteUrl() {
        return process.env.NEXT_PUBLIC_SITE_URL || undefined
    },
    /** Address of the API. Comes before `apiBaseUrl` when both are set. */
    get apiUrl() {
        return process.env.NEXT_PUBLIC_API_URL || undefined
    },
    /** Address of the API. Unset, like `apiUrl`: http://localhost:8001. */
    get apiBaseUrl() {
        return process.env.NEXT_PUBLIC_API_BASE_URL || undefined
    },
    /** What the API paths start with; must be the same as API_PREFIX of the server. Unset: /api/v1. */
    get apiPrefix() {
        return process.env.NEXT_PUBLIC_API_PREFIX || undefined
    },
}

/** Only on the web server (proxy.ts). In the browser these are always undefined. */
export const serverEnv = {
    /** SECRET. Proves to the API that this server wrote the visitor's IP; must be the same as on the API. */
    get proxySecret() {
        return process.env.WEB_PROXY_SECRET || undefined
    },
    /** The proxies in front of this server: "false", a number from 1 to 10, or "cloudflare" (docs/operations/DOCKER.md). */
    get trustProxy() {
        return process.env.WEB_TRUST_PROXY || undefined
    },
    /** "true": the browser only reports what the Content-Security-Policy would block (docs/operations/DOCKER.md). */
    get cspReportOnly() {
        return process.env.WEB_CSP_REPORT_ONLY || undefined
    },
}

/** Set by Next.js itself: "development" for `next dev`, "production" for `next build` and `next start`. */
export const isDev = process.env.NODE_ENV === "development"
export const isProd = process.env.NODE_ENV === "production"
