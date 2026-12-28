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
