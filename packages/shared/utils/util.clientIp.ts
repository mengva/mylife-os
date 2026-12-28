// How the web server and the API find the visitor's IP behind reverse proxies.
// Pure functions without env access, so both apps use exactly the same rules.

/** How the client IP is read when the app sits behind a reverse proxy. */
export type TrustProxySetting =
    | { mode: "none" }
    | { mode: "cloudflare" }
    | { mode: "hops"; hops: number };

export const TRUST_PROXY_MAX_HOPS = 10;

/**
 * The web server calls the API for the browser (/api/v1/trpc), so the API would see every visitor
 * with the web server's IP. The web server sends the visitor's IP in the first header, and
 * the second one proves that the web server wrote it.
 */
export const WEB_CLIENT_IP_HEADER = "x-mylife-client-ip";
export const WEB_PROXY_SECRET_HEADER = "x-mylife-proxy-secret";

/**
 * Values of TRUST_PROXY (API) and WEB_TRUST_PROXY (web):
 * - `false` or `0`: no proxy. The TCP peer address is the client.
 * - `1`..`10`: that many proxies append to X-Forwarded-For (nginx, Render, Railway,
 *   a load balancer). `true` means `1`.
 * - `cloudflare`: use CF-Connecting-IP. Only safe when the app accepts traffic from
 *   Cloudflare alone, otherwise anyone can send that header.
 * Returns null for any other value.
 */
export const parseTrustProxy = (raw: string | undefined): TrustProxySetting | null => {
    const value = (raw ?? "").trim().toLowerCase();
    if (value === "false" || value === "0") return { mode: "none" };
    if (value === "true") return { mode: "hops", hops: 1 };
    if (value === "cloudflare") return { mode: "cloudflare" };
    if (/^\d+$/.test(value)) {
        const hops = Number(value);
        if (hops >= 1 && hops <= TRUST_PROXY_MAX_HOPS) return { mode: "hops", hops };
    }
    return null;
};

/**
 * The client IP inside X-Forwarded-For when `hops` proxies sit in front.
 * Each proxy appends the address it received the request from, so the client is the
 * `hops`-th entry from the RIGHT. Entries further left were sent by the client itself
 * and can be anything, so they are never used. Returns undefined when the header has
 * fewer entries than expected (the request did not pass through every proxy).
 */
export const clientIpFromForwardedFor = (header: string | null | undefined, hops: number): string | undefined => {
    const entries = (header ?? "").split(",").map((entry) => entry.trim()).filter(Boolean);
    return entries.length >= hops ? entries[entries.length - hops] : undefined;
};

/** The client IP written by the trusted proxies, or undefined when there is none. */
export const clientIpFromProxyHeaders = (headers: Headers, trust: TrustProxySetting): string | undefined => {
    if (trust.mode === "cloudflare") return headers.get("cf-connecting-ip")?.trim() || undefined;
    if (trust.mode === "hops") return clientIpFromForwardedFor(headers.get("x-forwarded-for"), trust.hops);
    return undefined;
};
