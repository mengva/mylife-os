import { createHash, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { UserRoleDto } from '@/server/interfaces/interface.constants';
import type { Locale } from '@workspace/shared/locale/common';
export type { Locale };
import {
  WEB_CLIENT_IP_HEADER,
  WEB_PROXY_SECRET_HEADER,
  clientIpFromForwardedFor,
  clientIpFromProxyHeaders,
  parseTrustProxy,
} from '@workspace/shared/utils/util.clientIp';
export { clientIpFromForwardedFor };
import { CookieHelper } from '@/server/utils/util.cookie';
import { DeviceCryptoHelper, EMPTY_BODY_SHA256 } from '@/server/utils/util.deviceCrypto';
import { getAllowedOrigins } from '@/server/config/config.origins';
import { env } from '@/server/config/config.env';
import { getConnInfo } from '@hono/node-server/conninfo';
import type { Context as HonoContext, MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

export type UserInfoDto = {
  userId: string;
  role: UserRoleDto;
  deviceId?: string;
  sessionId?: string;
};

export type DeviceAuthHeaders = {
  deviceId: string;
  requestId: string;
  timestamp: string;
  signature: string;
  algorithm: string;
};

export type CanonicalRequestMeta = {
  /**
   * This API's own canonical origin (from API_ORIGIN). The client signs the API origin it
   * calls, so the signature is bound to this server, and it does not depend on the browser
   * sending an Origin header (browsers omit it on same-origin GET requests).
   */
  origin: string;
  method: string;
  pathWithQuery: string;
  bodySha256: string;
};

export type AppVariables = {
  ip: string;
  userAgent: string;
  userInfo: UserInfoDto;
  deviceFingerprint: string;
  locale: Locale;
};

export type AppEnv = {
  Variables: AppVariables;
};

declare module 'hono' {
  interface ContextVariableMap extends AppVariables { }
}

/** Factory, not a shared constant: a shared object could leak state between requests if mutated. */
const createAnonymousUser = (): UserInfoDto => ({
  userId: '',
  role: '' as UserRoleDto,
  sessionId: '',
  deviceId: '',
});

const sha256 = (value: string): Buffer => createHash('sha256').update(value, 'utf8').digest();

/**
 * The visitor's IP sent by our web server, which calls the API for the browser. Accepted only
 * with WEB_PROXY_SECRET, because anyone can send the header itself.
 */
const clientIpFromWebServer = (headers: Headers): string | undefined => {
  const secret = process.env.WEB_PROXY_SECRET;
  const sentSecret = headers.get(WEB_PROXY_SECRET_HEADER);
  // Hashed first, so both sides have the same length and the time taken tells nothing.
  if (!secret || !sentSecret || !timingSafeEqual(sha256(sentSecret), sha256(secret))) {
    return undefined;
  }
  const ip = headers.get(WEB_CLIENT_IP_HEADER)?.trim() ?? '';
  return isIP(ip) ? ip : undefined;
};

/**
 * The client IP: the visitor our web server vouches for, otherwise what the proxies in front
 * of the API wrote (TRUST_PROXY, see parseTrustProxy), otherwise the TCP peer address.
 * A client cannot choose any of these by sending a header.
 */
export const getIPAddress = (c: HonoContext): string => {
  const headers = c.req.raw.headers;
  const trust = parseTrustProxy(process.env.TRUST_PROXY) ?? { mode: 'none' };
  const ip = clientIpFromWebServer(headers) ?? clientIpFromProxyHeaders(headers, trust);
  if (ip) {
    return ip;
  }

  try {
    return getConnInfo(c).remote.address || 'unknown';
  } catch {
    return 'unknown';
  }
};

export const getLocale = (c: HonoContext<AppEnv>): Locale => {
  const rawLocale =
    c.req.header('x-locale') ||
    c.req.header('accept-language') ||
    '';
  const match = rawLocale.toLowerCase().match(/\b(lo|en)\b/);
  return match?.[1] === 'lo' ? 'lo' : 'en';
};

// Header names are case-insensitive, so one lookup is enough.
export const getUserAgent = (c: HonoContext<AppEnv>) =>
  c.req.header('user-agent') ?? '';

export const getDeviceFingerPrint = (c: HonoContext<AppEnv>) =>
  c.req.header('x-device-fingerprint') ?? '';

/**
 * Returns the request Origin only if it is on the allowlist, otherwise "".
 * CORS only protects browsers; a non-browser client can send any Origin header,
 * so validate it before using it to bind a browser login proof.
 */
export const getTrustedOrigin = (c: HonoContext): string => {
  const rawOrigin = c.req.header('origin');
  return DeviceCryptoHelper.isAllowedOrigin(rawOrigin, getAllowedOrigins())
    ? (rawOrigin as string)
    : '';
};

let cachedApiOrigin: string | null = null;

/**
 * The origin clients put into every request signature (e.g. "http://localhost:8001").
 * Normalized through URL so "http://host:8001/" and "http://host:8001" both work.
 * If API_ORIGIN is missing/invalid this returns "" so signed requests are rejected
 * (fail closed) instead of crashing every request, including public ones.
 */
export const getApiOrigin = (): string => {
  if (cachedApiOrigin === null) {
    try {
      cachedApiOrigin = new URL(env('API_ORIGIN')).origin;
    } catch {
      console.error('[auth] API_ORIGIN is missing or invalid; signed requests will be rejected');
      cachedApiOrigin = '';
    }
  }
  return cachedApiOrigin;
};

export const getDeviceAuthHeaders = (c: HonoContext): DeviceAuthHeaders => ({
  deviceId: c.req.header('x-device-id') ?? '',
  requestId: c.req.header('x-request-id') ?? '',
  timestamp: c.req.header('x-timestamp') ?? '',
  signature: c.req.header('x-signature') ?? '',
  algorithm: c.req.header('x-signature-algorithm') ?? '',
});

/**
 * Builds the canonical request used for device-signature verification.
 * Uses c.req.arrayBuffer() (cached by Hono) so later c.req.json() / validators
 * can still read the body without a second copy. Pair with hono/body-limit.
 * Call it only where a signature is verified, since it hashes the whole body.
 */
export const getCanonicalRequest = async (c: HonoContext): Promise<CanonicalRequestMeta> => {
  const method = c.req.method.toUpperCase();
  const parsedUrl = new URL(c.req.url);
  const pathWithQuery = `${parsedUrl.pathname}${parsedUrl.search}`;

  let bodySha256 = EMPTY_BODY_SHA256;
  if (method !== 'GET' && method !== 'HEAD') {
    try {
      const buffer = await c.req.arrayBuffer();
      if (buffer.byteLength > 0) {
        bodySha256 = DeviceCryptoHelper.sha256Hex(buffer);
      }
    } catch {
      bodySha256 = EMPTY_BODY_SHA256;
    }
  }

  return {
    origin: getApiOrigin(),
    method,
    pathWithQuery,
    bodySha256,
  };
};

/**
 * REST: populates the Hono context variables (ip, userAgent, ...) so handlers
 * and auth middleware can use c.get(...). Mount before all routes:
 *   app.use('*', requestContextMiddleware);
 */
export const requestContextMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  c.set('ip', getIPAddress(c));
  c.set('userAgent', getUserAgent(c));
  c.set('deviceFingerprint', getDeviceFingerPrint(c));
  c.set('locale', getLocale(c));
  c.set('userInfo', createAnonymousUser());
  await next();
};

/** tRPC: builds the per-request context. */
export const createdTRPCContext = async (c: HonoContext) => {
  const userAgent = getUserAgent(c);
  const ipAddress = getIPAddress(c);
  const deviceFingerprint = getDeviceFingerPrint(c);
  const locale = getLocale(c);
  const trustedOrigin = getTrustedOrigin(c);
  const authHeaders = getDeviceAuthHeaders(c);
  const canonicalRequest = await getCanonicalRequest(c);

  return {
    req: c.req.raw,
    res: c.res,
    c,
    ip: ipAddress,
    userInfo: createAnonymousUser(),
    deviceFingerprint,
    userAgent,
    corsOrigin: trustedOrigin,
    locale,
    authHeaders,
    canonicalRequest,
    // Merge so partial options keep the secure defaults (httpOnly, secure, sameSite, ...).
    setCookie: (name: string, value: string, options?: Parameters<typeof setCookie>[3]) =>
      setCookie(c, name, value, { ...CookieHelper.option, ...options }),
    getCookie: (name: string) => getCookie(c, name),
    deleteCookie: (name: string) =>
      deleteCookie(c, name, {
        path: CookieHelper.option.path,
        domain: CookieHelper.option.domain,
        secure: CookieHelper.option.secure,
        sameSite: CookieHelper.option.sameSite,
      }),
  };
};

export type MyContext = Awaited<ReturnType<typeof createdTRPCContext>>;