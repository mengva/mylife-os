import { UserRoleDto } from '@/server/interfaces/interface.constants';
import type { Locale } from '@/server/packages/locale/locale.type';
export type { Locale };
import { CookieHelper } from '@/server/utils/util.cookie';
import { DeviceCryptoHelper, EMPTY_BODY_SHA256 } from '@/server/utils/util.deviceCrypto';
import type { Context as HonoContext } from 'hono';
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
};

export type CanonicalRequestMeta = {
  method: string;
  pathWithQuery: string;
  bodySha256: string;
};

export type AppVariables = {
  // bodyInfo: Record<string, unknown>;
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

const ANONYMOUS_USER: UserInfoDto = {
  userId: "",
  role: '' as UserRoleDto,
  sessionId: "",
  deviceId: ""
};

export const getIPAddress = (c: HonoContext<AppEnv>): string => {
  const forwarded = c.req.header('x-forwarded-for');
  return (
    c.req.header('cf-connecting-ip') ||
    c.req.header('x-real-ip') ||
    (forwarded?.split(',')[0]?.trim() ?? undefined) ||
    '127.0.0.1'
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

export const getUserAgent = (c: HonoContext<AppEnv>) =>
  c.req.header('user-agent') ?? c.req.header('User-Agent') ?? '';

export const getDeviceFingerPrint = (c: HonoContext<AppEnv>) =>
  c.req.header('x-device-fingerprint') ?? '';

export const createdTRPCContext = async (c: HonoContext) => {
  const userAgent = getUserAgent(c);
  const ipAddress = getIPAddress(c);
  const deviceFingerprint = getDeviceFingerPrint(c);
  const locale = getLocale(c);

  const authHeaders: DeviceAuthHeaders = {
    deviceId: c.req.header('x-device-id') ?? '',
    requestId: c.req.header('x-request-id') ?? '',
    timestamp: c.req.header('x-timestamp') ?? '',
    signature: c.req.header('x-signature') ?? '',
  };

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

  const canonicalRequest: CanonicalRequestMeta = {
    method,
    pathWithQuery,
    bodySha256,
  };

  return {
    req: c.req.raw,
    res: c.res,
    c,
    ip: ipAddress,
    userInfo: {
      userId: "",
      role: "" as UserRoleDto,
    } as UserInfoDto,
    bodyInfo: {} as Record<string, unknown>,
    deviceFingerprint,
    userAgent,
    locale,
    authHeaders,
    canonicalRequest,
    setCookie: (name: string, value: string, options?: Parameters<typeof setCookie>[3]) =>
      setCookie(c, name, value, options ? options : CookieHelper.option),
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
