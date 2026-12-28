/**
 * Security headers that are the same for every response of the web app (used by next.config.js).
 * The Content-Security-Policy changes per request, so proxy.ts sets it.
 */
export function getStaticSecurityHeaders(isProduction) {
  const headers = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    // Other sites cannot show our pages in a frame and trick people into clicking them.
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // The gallery takes photos: only our own pages may ask for the camera.
    { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
  ];
  // Not for subdomains: other sites on the same domain may not use HTTPS.
  if (isProduction) headers.push({ key: "Strict-Transport-Security", value: "max-age=31536000" });
  return headers;
}
