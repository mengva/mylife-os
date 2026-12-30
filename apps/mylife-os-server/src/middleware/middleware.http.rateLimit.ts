import { RateLimiterMemory } from 'rate-limiter-flexible';
import type { Context as HonoContext } from "hono"
import { clientIpFromForwardedFor, getIPAddress, type Locale } from '../server/trpc/trpc.context';
import { getSecurityMessage } from '../locales/auth/locale.auth.security';
import { redis } from '../lib/redis';
import { REST_AUTH_PATH, TRPC_PATH } from '../server/api.constants';
import { toRateLimitIp } from '../utils/util.rateLimitIp';

export { clientIpFromForwardedFor };

/**
 * Auth procedures that get the strict limiter. The same names are used by
 * tRPC (/api/v1/trpc/app.auth.<name>) and REST (/api/v1/auth/<name>).
 */
const AUTH_LIMITED_PROCEDURES: ReadonlySet<string> = new Set([
    'signIn',
    'verifyOtp',
    'resendOtp',
    'sendCodeSignInOTP',
    'resendCodeSignInOTP',
    'signInOTP',
    'sendResetPasswordOTP',
    'resendResetPasswordOTP',
    'resetPassword',
    'changePassword',
    'register',
    'resendRegisterCode',
    'verifyRegister',
]);

/** Paths that are never rate limited (platform health checks hit them constantly). */
const RATE_LIMIT_EXEMPT_PATHS: ReadonlySet<string> = new Set(['/health', '/ready']);

const TRPC_PREFIX = `${TRPC_PATH}/`;
const TRPC_AUTH_PREFIX = 'app.auth.';
const REST_AUTH_PREFIX = `${REST_AUTH_PATH}/`;
const MEDIA_PREFIX = '/media/';

const AUTH_POINTS = 15; // 15 auth mutation attempts
const AUTH_DURATION_SECONDS = 900; // per 15 minutes
const AUTH_BLOCK_SECONDS = 300; // block for 5 minutes (matches the message)
const API_POINTS = 100; // 100 requests
const API_DURATION_SECONDS = 60; // per minute
// Photos count apart from the API: one page shows up to 24, which would use up the API limit.
const MEDIA_POINTS = 300; // 300 photos per minute

const AUTH_REDIS_KEY_PREFIX = 'ratelimit:auth:';
const API_REDIS_KEY_PREFIX = 'ratelimit:api:';
const MEDIA_REDIS_KEY_PREFIX = 'ratelimit:media:';
const REDIS_TIMEOUT_MS = 1_500;

export const decodePath = (path: string): string => {
    try {
        return decodeURIComponent(path);
    } catch {
        return path;
    }
};

const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> =>
    new Promise<T>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`Redis timeout after ${ms}ms`)), ms);
        promise.then(
            (value) => { clearTimeout(timer); resolve(value); },
            (error) => { clearTimeout(timer); reject(error); }
        );
    });

export type RateLimitResult =
    | { limited: false }
    | { limited: true; message: string; retryAfterSeconds: number };

/** The Redis commands the auth limiter needs (the Upstash client satisfies this). */
export type RateLimitStore = {
    pipeline(): {
        pttl(key: string): unknown;
        incrby(key: string, increment: number): unknown;
        expire(key: string, seconds: number, option?: 'NX'): unknown;
        exec(): Promise<unknown[]>;
    };
    set(key: string, value: string, opts: { ex: number }): Promise<unknown>;
};

export class RateLimiterMiddleware {
    /**
     * Shared store for the auth limiter, so the limit survives restarts and is the same
     * across instances. Replaceable in tests.
     */
    public static store: RateLimitStore = redis as unknown as RateLimitStore;

    /** Used only when Redis is unreachable, so login keeps working (per-process limit). */
    public static authLimiter = new RateLimiterMemory({
        points: AUTH_POINTS,
        duration: AUTH_DURATION_SECONDS,
        blockDuration: AUTH_BLOCK_SECONDS,
    });

    /** Used only if Redis is unavailable, like the others. */
    public static mediaLimiter = new RateLimiterMemory({ points: MEDIA_POINTS, duration: API_DURATION_SECONDS });

    /** Used only if Redis is unavailable; Redis is the normal cross-instance API limiter. */
    public static apiLimiter = new RateLimiterMemory({
        points: API_POINTS,
        duration: API_DURATION_SECONDS,
    });

    /**
     * The client IP used as the rate-limit key. Delegates to getIPAddress so rate limiting
     * and request context find the client the same way; an IPv6 network counts as one client.
     */
    public static getIpAddress(c: HonoContext): string {
        return toRateLimitIp(getIPAddress(c));
    }

    /**
     * How many strict-limited auth calls this request contains (0 = not an auth request).
     * A tRPC batch (/api/v1/trpc/a,b,c?batch=1) is counted per procedure, so one request
     * carrying many verifyOtp calls cannot bypass the limit.
     */
    public static countAuthCalls(c: HonoContext): number {
        const path = decodePath(c.req.path);

        if (path.startsWith(TRPC_PREFIX)) {
            return path
                .slice(TRPC_PREFIX.length)
                .split(',')
                .map((procedure) => procedure.trim().replace(/\/+$/, ''))
                .filter((procedure) =>
                    procedure.startsWith(TRPC_AUTH_PREFIX) &&
                    AUTH_LIMITED_PROCEDURES.has(procedure.slice(TRPC_AUTH_PREFIX.length))
                ).length;
        }

        if (path.startsWith(REST_AUTH_PREFIX)) {
            const name = path.slice(REST_AUTH_PREFIX.length).replace(/\/+$/, '');
            return AUTH_LIMITED_PROCEDURES.has(name) ? 1 : 0;
        }

        return 0;
    }

    /**
     * Fixed-window auth limit in Redis, in one round trip:
     * PTTL(block) + INCRBY(count) + EXPIRE NX(count) + PTTL(count).
     * Returns the seconds to wait when limited, 0 when allowed.
     */
    private static async consumeAuthInRedis(key: string, points: number): Promise<number> {
        const countKey = `${AUTH_REDIS_KEY_PREFIX}${key}`;
        const blockKey = `${AUTH_REDIS_KEY_PREFIX}block:${key}`;

        const pipeline = this.store.pipeline();
        pipeline.pttl(blockKey);
        pipeline.incrby(countKey, points);
        pipeline.expire(countKey, AUTH_DURATION_SECONDS, 'NX');
        const [blockPttl, count] = (await withTimeout(pipeline.exec(), REDIS_TIMEOUT_MS)) as [
            number,
            number,
            unknown,
        ];

        if (Number(blockPttl) > 0) {
            return Math.ceil(Number(blockPttl) / 1000);
        }

        if (Number(count) > AUTH_POINTS) {
            await withTimeout(
                this.store.set(blockKey, '1', { ex: AUTH_BLOCK_SECONDS }),
                REDIS_TIMEOUT_MS
            );
            return AUTH_BLOCK_SECONDS;
        }

        return 0;
    }

    /** Shared fixed-window limit per minute. Redis makes the limit survive restarts and apply to every instance. */
    private static async consumePerMinuteInRedis(countKey: string, points: number): Promise<number> {
        const pipeline = this.store.pipeline();
        pipeline.incrby(countKey, 1);
        pipeline.expire(countKey, API_DURATION_SECONDS, 'NX');
        pipeline.pttl(countKey);
        const [count, , pttl] = (await withTimeout(pipeline.exec(), REDIS_TIMEOUT_MS)) as [
            number,
            unknown,
            number,
        ];

        if (Number(count) <= points) return 0;
        return Number(pttl) > 0 ? Math.ceil(Number(pttl) / 1000) : API_DURATION_SECONDS;
    }

    private static async consumeAuthInMemory(key: string, points: number): Promise<number> {
        try {
            await this.authLimiter.consume(key, points);
            return 0;
        } catch (rejection) {
            const msBeforeNext = Number((rejection as { msBeforeNext?: number })?.msBeforeNext);
            return msBeforeNext > 0 ? Math.ceil(msBeforeNext / 1000) : AUTH_BLOCK_SECONDS;
        }
    }

    public static async limitAuth(c: HonoContext, locale: Locale | undefined, points = 1): Promise<RateLimitResult> {
        const key = this.getIpAddress(c);

        let retryAfterSeconds: number;
        try {
            retryAfterSeconds = await this.consumeAuthInRedis(key, points);
        } catch (error) {
            const reason = error instanceof Error ? error.message : String(error);
            console.warn(`[rateLimit] Redis unavailable, using the in-memory auth limiter: ${reason}`);
            retryAfterSeconds = await this.consumeAuthInMemory(key, points);
        }

        if (retryAfterSeconds <= 0) {
            return { limited: false };
        }

        return {
            limited: true,
            retryAfterSeconds,
            message: getSecurityMessage(locale, 'authRateLimited', {
                minutes: Math.max(1, Math.ceil(retryAfterSeconds / 60)),
            }),
        };
    }

    public static limitApi(c: HonoContext, locale: Locale | undefined): Promise<RateLimitResult> {
        return this.limitPerMinute(c, locale, { name: 'API', keyPrefix: API_REDIS_KEY_PREFIX, points: API_POINTS, memory: this.apiLimiter });
    }

    public static limitMedia(c: HonoContext, locale: Locale | undefined): Promise<RateLimitResult> {
        return this.limitPerMinute(c, locale, { name: 'media', keyPrefix: MEDIA_REDIS_KEY_PREFIX, points: MEDIA_POINTS, memory: this.mediaLimiter });
    }

    private static async limitPerMinute(
        c: HonoContext,
        locale: Locale | undefined,
        limit: { name: string; keyPrefix: string; points: number; memory: RateLimiterMemory }
    ): Promise<RateLimitResult> {
        try {
            const retryAfterSeconds = await this.consumePerMinuteInRedis(`${limit.keyPrefix}${this.getIpAddress(c)}`, limit.points);
            if (retryAfterSeconds <= 0) return { limited: false };
            return {
                limited: true,
                retryAfterSeconds,
                message: getSecurityMessage(locale, 'tooManyRequests'),
            };
        } catch (error) {
            const reason = error instanceof Error ? error.message : String(error);
            console.warn(`[rateLimit] Redis unavailable, using the in-memory ${limit.name} limiter: ${reason}`);
            try {
                await limit.memory.consume(this.getIpAddress(c));
                return { limited: false };
            } catch (rejection) {
            const msBeforeNext = Number((rejection as { msBeforeNext?: number })?.msBeforeNext);
            return {
                limited: true,
                retryAfterSeconds: msBeforeNext > 0 ? Math.ceil(msBeforeNext / 1000) : API_DURATION_SECONDS,
                message: getSecurityMessage(locale, 'tooManyRequests'),
            };
            }
        }
    }

    /** Decides whether this request is over its limit. Does not build the response. */
    public static async check(c: HonoContext, locale?: Locale): Promise<RateLimitResult> {
        if (c.req.method === 'OPTIONS' || RATE_LIMIT_EXEMPT_PATHS.has(c.req.path)) {
            return { limited: false };
        }

        if (c.req.path.startsWith(MEDIA_PREFIX)) return this.limitMedia(c, locale);

        const authCalls = this.countAuthCalls(c);
        return authCalls > 0
            ? this.limitAuth(c, locale, authCalls)
            : this.limitApi(c, locale);
    }
}
