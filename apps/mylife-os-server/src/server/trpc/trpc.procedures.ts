import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { MyContext } from "./trpc.context";
import { AUTH_TOKEN_NAME } from "@/server/utils/util.variable";
import { UserAuthMiddlewareHelper, type AuthResult } from "@/server/utils/util.authMiiddleware";
import { tRPCErrorHelper } from "@/server/utils/util.handleTRPCError";
import { executeCookieOperationsOnTRPC, getSessionRenewalCookies } from "@/server/modules/auth/core/cookie/auth.cookie";
import { getAuthMiddlewareMessage } from "@/server/locales/auth/locale.auth.middleware";
import { AuthError } from "@/server/modules/auth/core/error/auth.error";
import { can, type Permission } from "@workspace/shared/schema/auth";
import type { Locale } from "@workspace/shared/locale/common";
import type { ZodTypeAny } from "zod";

export const t = initTRPC.context<MyContext>().create({
  transformer: superjson,
  // Adds `fieldErrors` (field -> localized message) when the error carries them, so a form can
  // show each message under its input. Same field as the REST adapter. Nothing else changes.
  errorFormatter({ shape, error }) {
    const fieldErrors = error.cause instanceof AuthError ? error.cause.fieldErrors : undefined;
    return fieldErrors ? { ...shape, data: { ...shape.data, fieldErrors } } : shape;
  },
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

/**
 * One auth check per HTTP request, shared by every procedure in a tRPC batch.
 *
 * A batch (`/trpc/a,b,c?batch=1`) is ONE signed request with ONE x-request-id, but
 * the middleware runs once per procedure. Checking each one separately made the replay
 * guard accept only the first procedure and reject the rest with UNAUTHORIZED, which
 * the dashboard took as an invalid session and signed the user out (e.g. when the tab
 * regains focus and several queries refetch together).
 * The signature covers the whole batch URL, so one successful check is valid for all of it.
 * Keyed by the raw Request, so the entry is dropped with the request.
 * Running once also means a renewed session cookie is sent once, not once per procedure.
 */
const authByRequest = new WeakMap<Request, Promise<AuthResult>>();

const requireAuthOnce = (ctx: MyContext): Promise<AuthResult> => {
  let authPromise = authByRequest.get(ctx.req);
  if (!authPromise) {
    const params = getAuthContextKeys(ctx);
    authPromise = UserAuthMiddlewareHelper.requireAuth(params).then((authData) => {
      // Sliding session: the expiry moved, so the browser needs the cookie again.
      executeCookieOperationsOnTRPC(ctx, getSessionRenewalCookies(params.token, authData.renewedCookieMaxAge));
      return authData;
    });
    authByRequest.set(ctx.req, authPromise);
  }
  return authPromise;
};

// ============================================
// Auth Middleware
// ============================================
const isAuthenticated = t.middleware(async ({ ctx, next }) => {
  try {
    const authData = await requireAuthOnce(ctx);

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
    throw tRPCErrorHelper.tRPCError(error, ctx.locale);
  }
});

const isUnauthenticatedOnly = t.middleware(async ({ ctx, next }) => {
  try {
    await UserAuthMiddlewareHelper.preventReAuth(getAuthContextKeys(ctx), () => requireAuthOnce(ctx));
  } catch (error) {
    // Map AuthError (e.g. "already authenticated" -> BAD_REQUEST) to its tRPC code,
    // instead of letting tRPC report it as INTERNAL_SERVER_ERROR.
    if (error instanceof TRPCError) throw error;
    throw tRPCErrorHelper.tRPCError(error, ctx.locale);
  }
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

/**
 * Checks a system permission (see ROLE_PERMISSIONS in the shared auth constants).
 * Runs after isAuthenticated, so the role is the one read from the database for this request.
 */
const requirePermission = (permission: Permission) =>
  t.middleware(({ ctx, next }) => {
    if (!can(ctx.userInfo?.role, permission)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: getAuthMiddlewareMessage(ctx.locale, "noPermission"),
      });
    }
    return next();
  });

/** Must be logged in and have the permission */
export const permissionProcedure = (permission: Permission) =>
  protectedProcedure.use(requirePermission(permission));

/**
 * Validates the raw input with the schema for the request's locale, so a rejected input
 * gets its first error in the user's language (en / lo) as a plain message.
 * Add it with `.use(...)` before `.input(schema)`: `.input` still gives the procedure its
 * typed, parsed input (and validates again, which now always passes).
 */
export const localizedInput = (getSchema: (locale: Locale) => ZodTypeAny) =>
  t.middleware(async ({ ctx, getRawInput, next }) => {
    const result = getSchema(ctx.locale).safeParse(await getRawInput());
    if (!result.success) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: result.error.issues[0]?.message ?? result.error.message,
        cause: result.error,
      });
    }
    return next();
  });
