export function resolveApiBaseUrl(apiUrl, apiBaseUrl) {
  return apiUrl || apiBaseUrl || "http://localhost:8001";
}

/**
 * Where tRPC lives, on this site and on the API: the browser signs this path, so both must be
 * the same. `apiPrefix`: NEXT_PUBLIC_API_PREFIX, the same value as API_PREFIX of the server
 * ("/api/v1" when unset). Anything else stops the build.
 */
export function resolveTrpcPath(apiPrefix) {
  const prefix = (apiPrefix?.trim() || "/api/v1").replace(/\/$/, "");
  if (!/^\/api\/v[1-9]\d*$/.test(prefix)) {
    throw new Error('NEXT_PUBLIC_API_PREFIX must look like "/api/v1"');
  }
  return `${prefix}/trpc`;
}

/**
 * What is wrong with NEXT_PUBLIC_SITE_URL for a site that is online, or null. Kept in this folder because the
 * Docker image copies it for next.config.js.
 */
export function siteUrlProblem(siteUrl) {
  if (!siteUrl?.trim()) return "is not set";
  const url = URL.canParse(siteUrl) ? new URL(siteUrl) : null;
  if (!url || !/^https?:$/.test(url.protocol)) return "is not a full address";
  if (/^(localhost|127\..*|0\.0\.0\.0|\[::1\])$/.test(url.hostname)) return "is the address of this computer";
  if (url.protocol !== "https:") return "does not start with https://";
  return null;
}
