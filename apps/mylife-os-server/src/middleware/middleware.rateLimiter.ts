import { RateLimiterMemory } from 'rate-limiter-flexible';
import type { Context as HonoContext } from "hono"
import type { Locale } from '../server/trpc/trpc.context';
import { getSecurityMessage } from '../locales/auth/locale.auth.security';

export class RateLimiterMiddleware {
    public static authLimiter = new RateLimiterMemory({
        points: 15, // 15 auth mutation attempts
        duration: 900, // per 15 minutes
        blockDuration: 300, // block for 5 minutes (matches message)
    });

    public static apiLimiter = new RateLimiterMemory({
        points: 100, // 100 requests
        duration: 60, // per minute
    });

    public static getIpAddress(c: HonoContext): string {
        const reqHeader = c.req.raw.headers;
        const forwardedFor = reqHeader.get('x-forwarded-for');
        if (forwardedFor) {
            const firstForwarded = forwardedFor.split(',')[0];
            return firstForwarded ? firstForwarded.trim() : '127.0.0.1';
        }
        const realIP = reqHeader.get('x-real-ip');
        if (realIP) {
            return realIP;
        }
        const cfConnectingIP = reqHeader.get('cf-connecting-ip');
        if (cfConnectingIP) {
            return cfConnectingIP;
        }
        // @ts-ignore - env specific
        const remoteAddr = c.env?.remoteAddr;
        return remoteAddr || '127.0.0.1';
    }

    public static rateLimitAuth = async (c: HonoContext, locale?: Locale) => {
        try {
            const key = this.getIpAddress(c);
            await this.authLimiter.consume(key);
            return {
                error: false
            }
        } catch (rateLimiterRes) {
            const res = rateLimiterRes as { msBeforeNext: number };
            return {
                error: true,
                message: getSecurityMessage(locale, 'authRateLimited', { minutes: 5 })
            }
        }
    };

    public static getUserAgent(reqHeader: HonoContext['req']['raw']['headers']) {
        return reqHeader.get('User-Agent');
    }

    public static rateLimitAPI = async (c: HonoContext, locale?: Locale) => {
        try {
            const key = this.getIpAddress(c);
            await this.apiLimiter.consume(key);
            return {
                error: false
            }
        } catch (rateLimiterRes) {
            return {
                error: true,
                message: getSecurityMessage(locale, 'tooManyRequests')
            }
        }
    };

    public static async rateLimitAuthAndApi(c: HonoContext, locale?: Locale) {
        const url = c.req.url;
        const authMutationPaths = [
            'app.auth.signIn',
            'app.auth.verifyOtp',
            'app.auth.resendOtp',
            'app.auth.sendCodeSignInOTP',
            'app.auth.resendCodeSignInOTP',
            'app.auth.signInOTP',
        ];
        const isAuthMutation = authMutationPaths.some((path) => url.includes(path));
        const result = isAuthMutation
            ? await this.rateLimitAuth(c, locale)
            : await this.rateLimitAPI(c, locale);

        if (result.error) {
            const err = new Error(
                result.message || getSecurityMessage(locale, 'tooManyRequests')
            ) as Error & { statusCode?: number };
            err.statusCode = 429;
            throw err;
        }
    }
}