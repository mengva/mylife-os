import { UserRoleDto } from '@/server/interfaces/interface.constants';
import type { Locale } from '@/server/packages/locale/locale.type';
export type { Locale };
import { CookieHelper } from '@/server/utils/util.cookie';
import { DeviceCryptoHelper, EMPTY_BODY_SHA256 } from '@/server/utils/util.deviceCrypto';
import { getAllowedOrigins } from '@/server/config/config.origins';
import { env } from '@/server/config/config.env';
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

/**
 * NOTE: these headers are only trustworthy when the server sits behind a proxy
 * that overwrites them (Cloudflare, nginx, ...). If the API is exposed directly,
 * a client can spoof them, so never use the IP alone for security decisions.
 */
export const getIPAddress = (c: HonoContext<AppEnv>): string => {
  const forwarded = c.req.header('x-forwarded-for');
  return (
    c.req.header('cf-connecting-ip') ||
    c.req.header('x-real-ip') ||
    (forwarded?.split(',')[0]?.trim() ?? undefined) ||
    'unknown'
  );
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
    bodyInfo: {} as Record<string, unknown>,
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