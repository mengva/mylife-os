import { env } from './config.env';

/**
 * Single source of truth for allowed browser origins.
 *
 * Used by:
 *  - the CORS middleware (what browsers may call this API)
 *  - the tRPC context (the Origin that gets bound into every request signature)
 *
 * Both MUST use the same list, otherwise CORS can pass while signature
 * verification fails (or the other way around).
 */
const DEV_ORIGINS = [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://127.0.0.1:3000',
];

let cached: string[] | null = null;

export const getAllowedOrigins = (): string[] => {
    if (cached) return cached;

    const configured = env('CORS_ORIGIN')
        .split(',')
        .map((o) => o.trim().replace(/\/+$/, ''))
        .filter(Boolean);

    cached =
        env('NODE_ENV') === 'production'
            ? configured
            : Array.from(new Set([...DEV_ORIGINS, ...configured]));

    return cached;
};