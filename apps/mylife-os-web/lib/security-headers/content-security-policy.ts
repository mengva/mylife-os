/** Request header that carries the nonce to app/layout.tsx. */
export const NONCE_HEADER = "x-nonce";

export type ContentSecurityPolicyOptions = {
  nonce: string;
  /** Public URL of the API: the browser opens its WebSocket there. */
  apiBaseUrl: string;
  /** `next dev`: React needs eval there. */
  isDevelopment: boolean;
};

/** A new random value for every request. A script without it does not run. */
export const createNonce = (): string => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));

/** What the browser may load and run on our pages. Everything not listed is refused. */
export const buildContentSecurityPolicy = ({ nonce, apiBaseUrl, isDevelopment }: ContentSecurityPolicyOptions): string => {
  const api = new URL(apiBaseUrl);
  const socketOrigin = `${api.protocol === "https:" ? "wss:" : "ws:"}//${api.host}`;

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // strict-dynamic: scripts with the nonce may load the other parts of the app.
    "script-src": ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'", ...(isDevelopment ? ["'unsafe-eval'"] : [])],
    // The palette and React write inline styles.
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "blob:", "https://res.cloudinary.com"],
    "media-src": ["'self'", "https://res.cloudinary.com"],
    "font-src": ["'self'"],
    "connect-src": ["'self'", api.origin, socketOrigin, "https://api.cloudinary.com"],
    // Reading an Excel file starts a worker from a blob.
    "worker-src": ["'self'", "blob:"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(directives).map(([name, sources]) => `${name} ${sources.join(" ")}`).join("; ");
};

/** The response header: WEB_CSP_REPORT_ONLY=true only reports in the browser console and blocks nothing. */
export const contentSecurityPolicyHeader = (reportOnly: string | undefined): string =>
  reportOnly?.trim().toLowerCase() === "true" ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy";
