export const AUTH_TOKEN_NAME = "tok_auth";

/**
 * Routes proxy.ts sends to /login when there is no auth cookie. Also used by
 * app/robots.ts, so the two lists cannot drift apart.
 *
 * NOTE: keep this in step with the folders in app/(protected): every one of them must
 * be listed here, or guests reach it without being sent to /login.
 */
export const PROTECTED_ROUTE_PREFIXES = [
  "/chat",
  "/dashboard",
  "/daily-life",
  "/finance",
  "/gallery",
  "/music",
  "/personal-growth",
  "/reports",
  "/settings",
  "/admin",
] as const;
