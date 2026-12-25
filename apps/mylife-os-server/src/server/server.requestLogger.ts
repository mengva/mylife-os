import type { MiddlewareHandler } from "hono";

type Log = (message: string) => void;

/**
 * Returns only the path component of a request URL.
 *
 * Query strings are deliberately excluded: WebSocket tickets and tRPC query inputs
 * can contain credentials or personal data, neither of which belongs in access logs.
 */
export const pathForAccessLog = (url: string): string => {
    try {
        return new URL(url).pathname;
    } catch {
        return "/";
    }
};

/** Minimal request log that never writes request query strings. */
export const requestLogger = (log: Log = console.log): MiddlewareHandler =>
    async (c, next) => {
        const path = pathForAccessLog(c.req.url);
        const method = c.req.method;
        log(`<-- ${method} ${path}`);

        const startedAt = Date.now();
        await next();
        log(`--> ${method} ${path} ${c.res.status} ${Date.now() - startedAt}ms`);
    };
