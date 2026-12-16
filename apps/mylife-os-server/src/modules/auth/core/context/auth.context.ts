import type { Context as HonoContext } from 'hono';
import { getCookie } from 'hono/cookie';
import { Locale } from "@/server/packages/locale/locale.type";
import {
    AUTH_TOKEN_NAME,
    OTP_CHALLENGE_TOKEN_NAME,
    SIGNIN_OTP_TOKEN_NAME,
} from "@/server/utils/util.variable";
import { DeviceCryptoHelper, EMPTY_BODY_SHA256 } from "@/server/utils/util.deviceCrypto";
import {
    type AppEnv,
    getApiOrigin,
    getDeviceFingerPrint,
    getIPAddress,
    getLocale,
    getTrustedOrigin,
    getUserAgent,
} from "@/server/server/trpc/trpc.context";

/**
 * Framework-independent AuthContext contract.
 * 
 * This defines the shared authentication context that both REST and tRPC adapters
 * must build from their respective transport-specific contexts. The contract is
 * completely independent of Express, tRPC, or any HTTP framework.
 * 
 * Adapters must create an object conforming to this shape from their framework-
 * specific context. A context factory is provided for tRPC and Express/REST adapters.
 */
export interface AuthContext {
    /** Generic cookie reader preserved for transport-independent cookie lookup */
    getCookie: (name: string) => string | undefined;
    /** Opaque session token (hashed in Redis, never sent to client) */
    token: string;
    /** Main auth token cookie value AUTH_TOKEN_NAME */
    authToken: string;
    /** OTP challenge cookie value (otp_challenge) */
    otpChallengeCookie: string;
    /** Sign-in OTP cookie value (reset_token_sign_in) */
    signInOtpCookie: string;
    /** User ID from the authenticated session */
    userId?: string;
    /** IP address from the request */
    ipAddress?: string;
    /** Device fingerprint (SHA-256 hex, from trusted device registration) */
    deviceFingerprint: string;
    /** Device ID bound to the session */
    deviceId: string;
    /** Request ID for replay protection */
    requestId: string;
    /** Timestamp of the request (ms since epoch) */
    timestamp: number;
    /** ECDSA P-256 signature over the canonical request payload */
    signature: string;
    /** Browser origin, validated against the allowlist for login-proof verification. */
    browserOrigin: string;
    /** API origin used by the client when signing authenticated API requests. */
    apiOrigin: string;
    /** HTTP method (uppercase) */
    method: string;
    /** Path + query string of the request */
    pathWithQuery: string;
    /** body SHA-256 hash (for request integrity verification) */
    bodySha256: string;
    /** User agent string from the request */
    userAgent?: string;
    /** Locale from request headers */
    locale?: Locale;
}

/**
 * Builds an AuthContext from a tRPC MyContext.
 * 
 * This function extracts all required fields from the tRPC context created by
 * `createdTRPCContext` in `trpc.context.ts`. It should be the single point
 * of context extraction for the tRPC adapter.
 */
export function buildAuthContextFromTRPC(ctx: any): AuthContext {
    const readCookie = (name: string): string | undefined => ctx.getCookie(name);
    return {
        getCookie: readCookie,
        token: readCookie(AUTH_TOKEN_NAME) || '',
        authToken: readCookie(AUTH_TOKEN_NAME) || '',
        otpChallengeCookie: readCookie(OTP_CHALLENGE_TOKEN_NAME) || '',
        signInOtpCookie: readCookie(SIGNIN_OTP_TOKEN_NAME) || '',
        userId: ctx.userInfo?.userId || undefined,
        ipAddress: ctx.ip,
        deviceFingerprint: ctx.deviceFingerprint || '',
        deviceId: ctx.userInfo?.deviceId || ctx.authHeaders.deviceId,
        requestId: ctx.authHeaders.requestId,
        timestamp: ctx.authHeaders.timestamp,
        signature: ctx.authHeaders.signature,
        browserOrigin: ctx.corsOrigin || '',
        apiOrigin: ctx.canonicalRequest.origin,
        method: ctx.canonicalRequest.method,
        pathWithQuery: ctx.canonicalRequest.pathWithQuery,
        bodySha256: ctx.canonicalRequest.bodySha256,
        userAgent: ctx.userAgent,
        locale: ctx.locale,
    };
}

/**
 * Builds an AuthContext from a Hono Context object.
 * 
 * Extracts the REST request metadata and separates the allowlisted browser origin
 * from the API origin used for signed protected requests.
 * 
 * @param c - Hono Context
 * @returns AuthContext conforming to the shared contract
 */
export async function buildAuthContextFromRequest(
    c: HonoContext<AppEnv>
): Promise<AuthContext> {
    const method = c.req.method.toUpperCase();
    const parsedUrl = new URL(c.req.url);
    const pathWithQuery = `${parsedUrl.pathname}${parsedUrl.search}`;

    let bodySha256 = EMPTY_BODY_SHA256;
    if (method !== 'GET' && method !== 'HEAD') {
        try {
            const clonedBuffer = await c.req.raw.clone().arrayBuffer();
            if (clonedBuffer.byteLength > 0) {
                bodySha256 = DeviceCryptoHelper.sha256Hex(clonedBuffer);
            }
        } catch {
            bodySha256 = EMPTY_BODY_SHA256;
        }
    }

    const userInfo = c.get('userInfo');
    const deviceFingerprint = c.get('deviceFingerprint') || getDeviceFingerPrint(c);
    const readCookie = (name: string): string | undefined => getCookie(c, name);

    return {
        getCookie: readCookie,
        token: readCookie(AUTH_TOKEN_NAME) || '',
        authToken: readCookie(AUTH_TOKEN_NAME) || '',
        otpChallengeCookie: readCookie(OTP_CHALLENGE_TOKEN_NAME) || '',
        signInOtpCookie: readCookie(SIGNIN_OTP_TOKEN_NAME) || '',
        userId: userInfo?.userId || undefined,
        ipAddress: getIPAddress(c),
        deviceFingerprint,
        deviceId: userInfo?.deviceId || c.req.header('x-device-id') || '',
        requestId: c.req.header('x-request-id') ?? '',
        timestamp: Number(c.req.header('x-timestamp')) || 0,
        signature: c.req.header('x-signature') ?? '',
        browserOrigin: getTrustedOrigin(c),
        apiOrigin: getApiOrigin(),
        method,
        pathWithQuery,
        bodySha256,
        userAgent: getUserAgent(c),
        locale: getLocale(c),
    };
}

/**
 * Context factory for creating AuthContext from tRPC MyContext.
 * 
 * This is the recommended way to build AuthContext in tRPC procedures,
 * ensuring consistency between the middleware and service layers.
 */
export const TRPCContextFactory = {
    fromContext: buildAuthContextFromTRPC,

    // Alias for convenience
    create: buildAuthContextFromTRPC,
};

/**
 * Context factory for creating AuthContext from REST/Express requests.
 * 
 * REST controllers should use this factory (or an equivalent) to ensure
 * the AuthContext shape is consistent across transports.
 */
export const RESTContextFactory = {
    fromRequest: buildAuthContextFromRequest,

    // Alias for convenience
    create: (c: HonoContext<AppEnv>) => buildAuthContextFromRequest(c),
};
