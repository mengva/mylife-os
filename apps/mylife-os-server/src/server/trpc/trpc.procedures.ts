import { initTRPC } from "@trpc/server"
import type { MyContext } from "./trpc.context";
import { parse, stringify } from "devalue";
import superjson from "superjson";
import { AUTH_TOKEN_NAME } from "@/server/utils/util.variable";
import { UserAuthMiddlewareHelper } from "@/server/utils/util.authMiiddleware";
import { tRPCErrorServices } from "@/server/utils/util.handleTRPCError";

export const transformer = {
  deserialize: (object: any) => parse(object),
  serialize: (object: any) => stringify(object),
};

export const t = initTRPC.context<MyContext>().create({
  transformer: superjson,
});

function getAuthContextKeys(ctx: MyContext) {
  return {
    token: ctx.getCookie(AUTH_TOKEN_NAME) || "",
    deviceFingerprint: ctx.deviceFingerprint || "",
    deviceId: ctx.authHeaders.deviceId,
    requestId: ctx.authHeaders.requestId,
    timestamp: ctx.authHeaders.timestamp,
    signature: ctx.authHeaders.signature,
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

  const authKeys = getAuthContextKeys(ctx);

  try {
    const authData = await UserAuthMiddlewareHelper.requireAuth(authKeys);

    return next({
      ctx: {
        ...ctx,
        userInfo: {
          userId: authData.userId,
          role: authData.role,
          deviceId: authData.deviceId,
          sessionId: authData.sessionId,
        },
        deviceFingerprint: authData.deviceFingerprint
      },
    });
  } catch (error: any) {
    throw tRPCErrorServices.tRPCError(error);
  }
});

const isUnauthenticatedOnly = t.middleware(async ({ ctx, next }) => {

  const authKeys = getAuthContextKeys(ctx);

  await UserAuthMiddlewareHelper.preventReAuth(authKeys);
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

/** Must be unauthenticatedOnly */
export const guestProcedure = t.procedure.use(isUnauthenticatedOnly);