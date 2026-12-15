import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { MyContext } from "./trpc.context";
import { AUTH_TOKEN_NAME } from "@/server/utils/util.variable";
import { UserAuthMiddlewareHelper } from "@/server/utils/util.authMiiddleware";
import { tRPCErrorServices } from "@/server/utils/util.handleTRPCError";

export const t = initTRPC.context<MyContext>().create({
  transformer: superjson,
});

/**
 * Single place that maps the request context to requireAuth() params.
 * Do not duplicate this elsewhere: a copy that forgets a field (e.g. `origin`)
 * silently breaks signature verification.
 */
export function getAuthContextKeys(ctx: MyContext) {
  return {
    token: ctx.getCookie(AUTH_TOKEN_NAME) || "",
    deviceFingerprint: ctx.deviceFingerprint || "",
    deviceId: ctx.authHeaders.deviceId,
    requestId: ctx.authHeaders.requestId,
    timestamp: ctx.authHeaders.timestamp,
    signature: ctx.authHeaders.signature,
    origin: ctx.canonicalRequest.origin,
    method: ctx.canonicalRequest.method,
    pathWithQuery: ctx.canonicalRequest.pathWithQuery,
    bodySha256: ctx.canonicalRequest.bodySha256,
    userAgent: ctx.userAgent,
    locale: ctx.locale,
  };
}

// ============================================
// Auth Middleware
// ============================================
const isAuthenticated = t.middleware(async ({ ctx, next }) => {
  try {
    const authData = await UserAuthMiddlewareHelper.requireAuth(getAuthContextKeys(ctx));

    return next({
      ctx: {
        ...ctx,
        userInfo: {
          userId: authData.userId,
          role: authData.role,
          deviceId: authData.deviceId,
          sessionId: authData.sessionId,
        },
        deviceFingerprint: authData.deviceFingerprint,
      },
    });
  } catch (error) {
    // Keep the original code/message of errors we raised on purpose
    if (error instanceof TRPCError) throw error;
    throw tRPCErrorServices.tRPCError(error as any);
  }
});

const isUnauthenticatedOnly = t.middleware(async ({ ctx, next }) => {
  await UserAuthMiddlewareHelper.preventReAuth(getAuthContextKeys(ctx));
  return next();
});

// ============================================
// Procedures
// ============================================

/** Anyone can access */
export const router = t.router;
export const publicProcedure = t.procedure;

/** Must be logged in */
export const protectedProcedure = t.procedure.use(isAuthenticated);

/** Must be unauthenticated only */
export const guestProcedure = t.procedure.use(isUnauthenticatedOnly);
