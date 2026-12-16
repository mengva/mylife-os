import { Hono, type Context as HonoContext, type MiddlewareHandler } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { TRPCError } from "@trpc/server";
import type { AppEnv } from "../trpc/trpc.context";
import { buildAuthContextFromRequest } from "@/server/modules/auth/core/context/auth.context";
import {
  type RequireAuthParams,
  UserAuthMiddlewareHelper,
} from "@/server/utils/util.authMiiddleware";
import { ERROR_MAP } from "@/server/utils/util.errorMapper";

/**
 * Single place that maps the Hono request context to requireAuth() params.
 * Mirrors `getAuthContextKeys` in `trpc.procedures.ts` so REST and tRPC
 * extract the exact same fields (including `origin` and `bodySha256`) for
 * signature verification.
 */
export async function getAuthContextKeys(c: HonoContext<AppEnv>): Promise<RequireAuthParams> {
  const authContext = await buildAuthContextFromRequest(c);
  return {
    token: authContext.token,
    deviceFingerprint: authContext.deviceFingerprint,
    deviceId: authContext.deviceId,
    requestId: authContext.requestId,
    timestamp: String(authContext.timestamp || ""),
    signature: authContext.signature,
    origin: authContext.apiOrigin,
    method: authContext.method,
    pathWithQuery: authContext.pathWithQuery,
    bodySha256: authContext.bodySha256,
    userAgent: authContext.userAgent,
    locale: authContext.locale,
  };
}

function handleRESTMiddlewareError(c: HonoContext<AppEnv>, error: unknown) {
  if (error instanceof TRPCError) {
    const mapped = ERROR_MAP[error.code] ?? { httpCode: 500, trpcCode: "INTERNAL_SERVER_ERROR" };
    return c.json(
      {
        success: false,
        message: error.message,
      },
      mapped.httpCode as ContentfulStatusCode
    );
  }

  return c.json(
    {
      success: false,
      message: "Internal Server Error",
    },
    500
  );
}

// ============================================
// Auth Middleware
// ============================================
const isAuthenticated: MiddlewareHandler<AppEnv> = async (c, next) => {
  try {
    const authData = await UserAuthMiddlewareHelper.requireAuth(await getAuthContextKeys(c));

    c.set("userInfo", {
      userId: authData.userId,
      role: authData.role,
      deviceId: authData.deviceId,
      sessionId: authData.sessionId,
    });
    c.set("deviceFingerprint", authData.deviceFingerprint);

    return await next();
  } catch (error) {
    return handleRESTMiddlewareError(c, error);
  }
};

const isUnauthenticatedOnly: MiddlewareHandler<AppEnv> = async (c, next) => {
  try {
    await UserAuthMiddlewareHelper.preventReAuth(await getAuthContextKeys(c));
    return await next();
  } catch (error) {
    return handleRESTMiddlewareError(c, error);
  }
};

// ============================================
// Procedures (Hono equivalents of tRPC procedures)
// ============================================

/** Creates a typed Hono REST router */
export const router = () => new Hono<AppEnv>();

/** Anyone can access */
export const publicProcedure: MiddlewareHandler<AppEnv> = async (_c, next) => {
  await next();
};

/** Must be logged in */
export const protectedProcedure: MiddlewareHandler<AppEnv> = isAuthenticated;

/** Must be unauthenticated only */
export const guestProcedure: MiddlewareHandler<AppEnv> = isUnauthenticatedOnly;
