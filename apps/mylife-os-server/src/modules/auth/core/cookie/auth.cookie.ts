import type { Context as HonoContext } from "hono";
import { deleteCookie, setCookie } from "hono/cookie";
import { env } from "@/server/config/config.env";
import { CookieHelper } from "@/server/utils/util.cookie";
import {
    AUTH_TOKEN_NAME,
    OTP_CHALLENGE_TOKEN_NAME,
    REGISTER_TOKEN_NAME,
    RESET_TOKEN_NAME,
    SIGNIN_OTP_TOKEN_NAME,
    SIGNIN_RESET_TOKEN_NAME,
} from "@/server/utils/util.variable";

export interface CookieOptionDto {
    sameSite: 'strict' | 'lax' | 'none';
    secure: boolean;
    httpOnly: boolean;
    domain?: string;
    maxAge: number;
    path: string;
}

/**
 * Cookie option defaults matching the existing CookieHelper.option behavior.
 * 
 * Preserves existing cookie names, values, options, expiration, domain, path,
 * SameSite, Secure, and HttpOnly behavior.
 * 
 * @deprecated Use CookieOptionDto and helpers from shared auth core instead
 */
export const DEFAULT_COOKIE_OPTION: CookieOptionDto = {
    sameSite: 'lax',
    secure: false, // Set per-environment; overridden by CookieHelper.isProduction
    httpOnly: true,
    domain: undefined,
    maxAge: 60 * 60 * 24 * 30, // 30 days in seconds
    path: '/',
};

/**
 * Cookie option with production flag auto-detection.
 * 
 * Matches CookieHelper.option logic: secure=true in production, lax SameSite in all envs.
 */
export class CookieOptions {
    private static isProduction = env("NODE_ENV") === 'production';

    public static get options(): CookieOptionDto {
        return {
            sameSite: this.isProduction ? 'strict' : 'lax',
            secure: this.isProduction,
            httpOnly: true,
            domain: undefined,
            maxAge: 60 * 60 * 24 * 30, // 30 days in seconds
            path: '/',
        };
    }

    /**
     * Get the HTTP-only auth cookie name.
     * This must match the name used in tRPC auth cookie setting and REST auth.
     */
    public static get authTokenName(): string {
        return AUTH_TOKEN_NAME;
    }

    /**
     * Get the OTP challenge cookie name.
     */
    public static get otpChallengeName(): string {
        return OTP_CHALLENGE_TOKEN_NAME;
    }

    /**
     * Get the sign-in OTP cookie name.
     */
    public static get signInOtpName(): string {
        return SIGNIN_OTP_TOKEN_NAME;
    }

    /**
     * Create cookie options suitable for setting a cookie in Hono/Express.
     * 
     * @param options - Additional options to override defaults
     * @returns Partial CookieOptionDto merging defaults with overrides
     */
    public static withOptions(options: Partial<CookieOptionDto>): CookieOptionDto {
        return {
            sameSite: options.sameSite ?? (this.isProduction ? 'strict' : 'lax'),
            secure: options.secure ?? this.isProduction,
            httpOnly: options.httpOnly ?? true,
            domain: options.domain ?? undefined,
            maxAge: options.maxAge ?? (60 * 60 * 24 * 30),
            path: options.path ?? '/',
        };
    }

    /**
     * Create cookie deletion options.
     * 
     * Deletion uses the same path, domain, secure, and httpOnly options as creation,
     * with empty value and maxAge=0. The sameSite must be compatible with the creation
     * options.
     * 
     * @returns Partial CookieOptionDto for cookie deletion
     */
    public static deletionOptions(): Partial<CookieOptionDto> {
        return {
            sameSite: this.isProduction ? 'strict' : 'lax',
            secure: this.isProduction,
            httpOnly: true,
            maxAge: 0,
            path: '/',
        };
    }
}

/**
 * Shared cookie name constants.
 * 
 * These must be identical between REST and tRPC adapters to ensure
 * session compatibility across transports.
 */
export const CookieNames = {
    /** Main auth cookie - HttpOnly, sets on login, read on protected routes */
    AUTH_TOKEN: AUTH_TOKEN_NAME,

    /** OTP challenge cookie - sets during OTP flow, clears on OTP verification */
    OTP_CHALLENGE: OTP_CHALLENGE_TOKEN_NAME,

    /** Sign-in OTP cookie - sets during email code sign-in flow */
    SIGN_IN_OTP: SIGNIN_OTP_TOKEN_NAME,

    /** Reset password cookie */
    RESET_TOKEN: RESET_TOKEN_NAME,

    /** Sign-in reset cookie */
    SIGNIN_RESET_TOKEN: SIGNIN_RESET_TOKEN_NAME,

    /** Self-registration cookie - sets when the code is sent, clears when the account is created */
    REGISTER_TOKEN: REGISTER_TOKEN_NAME,
};

/**
 * Parse a cookie value safely.
 * 
 * Handles the case where a cookie may not exist or may be empty.
 * 
 * @param rawCookie - Raw cookie value from request
 * @returns Parsed cookie value or empty string if not found
 */
export function parseCookieValue(rawCookie: string | undefined | null): string {
    if (!rawCookie) {
        return '';
    }
    return String(rawCookie).trim();
}

/**
 * Check if a cookie is present in the request.
 * 
 * @param req - Request object with headers containing cookie
 * @param cookieName - Name of the cookie to check
 * @returns Boolean indicating if cookie exists and has a value
 */
export function cookieIsPresent(
    req: { headers: { cookie?: string } },
    cookieName: string
): boolean {
    const cookieHeader = req.headers.cookie;
    if (!cookieHeader) {
        return false;
    }

    // Simple cookie name matching (case-insensitive)
    const cookies = cookieHeader.split(';').map(c => c.trim());
    return cookies.some(cookie => {
        const [name] = cookie.split('=');
        return name?.trim().toLowerCase() === cookieName.toLowerCase();
    });
}

/**
 * Build an Authorization header value from a token.
 * 
 * Used for API calls that need token in header instead of cookie.
 * 
 * @param token - The session token value
 * @returns Authorization header string or empty string if no token
 */
export function buildAuthorizationHeader(token: string): string {
    if (!token) {
        return '';
    }
    return `Bearer ${token}`;
}

/**
 * Transport-independent description of a cookie mutation requested by a shared service.
 * Adapters (REST / tRPC) execute these operations against their HTTP context.
 */
export type CookieOperation =
    | {
        action: 'set';
        name: string;
        value: string;
        /** Seconds. Left out = a browser-session cookie, deleted when the browser closes. */
        maxAge?: number;
    }
    | {
        action: 'clear';
        name: string;
    };

/**
 * The auth cookie to send again after requireAuth extended the session (sliding
 * session): same token, new max-age. Empty when nothing was extended.
 */
export function getSessionRenewalCookies(token: string, renewedCookieMaxAge: number | undefined): CookieOperation[] {
    if (!token || !renewedCookieMaxAge || renewedCookieMaxAge <= 0) return [];
    return [{ action: 'set', name: AUTH_TOKEN_NAME, value: token, maxAge: renewedCookieMaxAge }];
}

/**
 * Explicit typed result returned by shared auth services so adapters can
 * execute cookie operations and context updates consistently.
 */
export interface AuthServiceResult<T = unknown> {
    response: T;
    cookies: CookieOperation[];
    clearUserInfo?: boolean;
}

/**
 * Executes cookie operations on a Hono Context using the existing CookieHelper.option
 * (preserving httpOnly, secure, sameSite, path, domain, and maxAge).
 */
export function executeCookieOperationsOnHono(
    c: HonoContext,
    operations: CookieOperation[]
): void {
    for (const op of operations) {
        if (op.action === 'set') {
            setCookie(c, op.name, op.value, {
                ...CookieHelper.option,
                maxAge: op.maxAge,
            });
        } else {
            deleteCookie(c, op.name, {
                path: CookieHelper.option.path,
                domain: CookieHelper.option.domain,
                secure: CookieHelper.option.secure,
                sameSite: CookieHelper.option.sameSite,
                httpOnly: CookieHelper.option.httpOnly,
            });
        }
    }
}

/**
 * Executes cookie operations on a tRPC MyContext using its setCookie / deleteCookie helpers.
 */
export function executeCookieOperationsOnTRPC(
    ctx: {
        setCookie: (name: string, value: string, options?: Parameters<typeof setCookie>[3]) => void;
        deleteCookie: (name: string) => void;
    },
    operations: CookieOperation[]
): void {
    for (const op of operations) {
        if (op.action === 'set') {
            ctx.setCookie(op.name, op.value, {
                ...CookieHelper.option,
                maxAge: op.maxAge,
            });
        } else {
            ctx.deleteCookie(op.name);
        }
    }
}