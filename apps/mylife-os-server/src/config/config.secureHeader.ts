import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { env, isProd } from './config.env';
import { getAllowedOrigins } from './config.origins';
import type { AppEnv } from '../server/trpc/trpc.context';

export class SecurityHeaders {
    public static setupCORS(app: Hono<AppEnv>) {
        const allowedOrigins = getAllowedOrigins();

        return app.use(
            '/*',
            cors({
                // No Origin header (curl, server-to-server, same-origin GET): send no CORS
                // header at all instead of echoing an allowed origin to an unknown caller.
                origin: (origin) => (origin && allowedOrigins.includes(origin) ? origin : null),
                credentials: true,
                maxAge: 86400, // 24 hours
                allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
                allowHeaders: [
                    'Content-Type',
                    'Authorization',
                    'X-Requested-With',
                    'x-device-fingerprint',
                    'x-device-id',
                    'x-request-id',
                    'x-timestamp',
                    'x-signature',
                    'x-signature-algorithm',
                    'x-locale',
                    'accept-language',
                ],
                // Set-Cookie is never readable by browser JS, so it is not listed here.
                // Retry-After lets the client show how long to wait after a 429.
                exposeHeaders: ['Content-Length', 'Retry-After'],
            })
        );
    }

    public static setupSecurityHeaders(app: Hono<AppEnv>) {
        return app.use('*', async (c, next) => {
            c.header('X-Content-Type-Options', 'nosniff');
            c.header('X-Frame-Options', 'DENY');
            c.header('X-XSS-Protection', '0');
            c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
            c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

            if (isProd) {
                // No `preload`: being on the browsers' preload list is hard to undo. Add it
                // only once every subdomain is permanently HTTPS.
                c.header(
                    'Strict-Transport-Security',
                    'max-age=31536000; includeSubDomains'
                );

                // This server only returns JSON, never HTML, so nothing may load or frame it.
                // (The web app's CSP belongs to the Next.js app, not here.)
                c.header(
                    'Content-Security-Policy',
                    "default-src 'none'; frame-ancestors 'none'"
                );
            }

            await next();
        });
    }
}