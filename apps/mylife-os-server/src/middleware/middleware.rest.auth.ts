import { TRPCError } from "@trpc/server";
import type { Context as HonoContext, MiddlewareHandler } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { AppEnv } from "@/server/server/trpc/trpc.context";
import { buildAuthContextFromRequest } from "@/server/modules/auth/core/context/auth.context";
import { executeCookieOperationsOnHono, getSessionRenewalCookies } from "@/server/modules/auth/core/cookie/auth.cookie";
import { RequireAuthParams, UserAuthMiddlewareHelper } from "@/server/utils/util.authMiiddleware";
import { ERROR_MAP } from "@/server/utils/util.errorMapper";
import { AppError } from "@/server/utils/util.errors";
import type { ErrorCode } from "@/server/utils/util.variable";
import { getAuthMiddlewareMessage } from "@/server/locales/auth/locale.auth.middleware";
import { can, type Permission } from "@/server/packages/schema/auth";

/** HTTP status for an error the auth helpers throw on purpose (AuthError / AppError / TRPCError). */
function getKnownStatus(error: unknown): number | undefined {
    if (error instanceof AppError || error instanceof TRPCError) {
        return ERROR_MAP[error.code as ErrorCode]?.httpCode ?? 500;
    }
    return undefined;
}

/**
 * Turns an error from UserAuthMiddlewareHelper into a JSON response.
 * - 4xx (not signed in, wrong device, ...): the error's own message, already in the
 *   request's language.
 * - 5xx or an unexpected error (database or Redis down, a bug): logged with the method
 *   and path, and the client gets only a generic message (en / lo). The details can
 *   contain table names, hosts or queries, so they stay in the server log.
 */
function handleMiddlewareError(c: HonoContext<AppEnv>, error: unknown) {
    const status = getKnownStatus(error) ?? 500;

    if (status < 500 && error instanceof Error) {
        return c.json({ success: false, message: error.message }, status as ContentfulStatusCode);
    }

    console.error(`[restAuth] ${c.req.method} ${c.req.path} failed:`, error);
    return c.json(
        { success: false, message: getAuthMiddlewareMessage(c.get("locale"), "internalError") },
        status as ContentfulStatusCode
    );
}

/**
 * Builds RequireAuthParams from a Hono Context using the shared AuthContext builder.
 */
export async function getAuthParamsFromHono(c: HonoContext<AppEnv>): Promise<RequireAuthParams> {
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

export class RESTUserAuthMiddleware {
    public static preventReAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
        try {
            const params = await getAuthParamsFromHono(c);
            await UserAuthMiddlewareHelper.preventReAuth(params);
            return await next();
        } catch (error) {
            return handleMiddlewareError(c, error);
        }
    };

    public static requireAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
        try {
            const params = await getAuthParamsFromHono(c);
            const authData = await UserAuthMiddlewareHelper.requireAuth(params);

            c.set("userInfo", {
                userId: authData.userId,
                role: authData.role,
                deviceId: authData.deviceId,
                sessionId: authData.sessionId,
            });
            c.set("deviceFingerprint", authData.deviceFingerprint);
            // Sliding session: the expiry moved, so the browser needs the cookie again.
            executeCookieOperationsOnHono(c, getSessionRenewalCookies(params.token, authData.renewedCookieMaxAge));

            return await next();
        } catch (error) {
            return handleMiddlewareError(c, error);
        }
    };

    /**
     * Checks a system permission (ROLE_PERMISSIONS in the shared auth constants), the same
     * check tRPC's permissionProcedure does. Use it after requireAuth, so the role is the
     * one read from the database for this request. Prefer createRouter's
     * permissionProcedure, which adds both.
     */
    public static requirePermission = (permission: Permission): MiddlewareHandler<AppEnv> => {
        return async (c, next) => {
            const role = c.get("userInfo")?.role;
            const locale = c.get("locale");

            if (!role) {
                return c.json({ success: false, message: getAuthMiddlewareMessage(locale, "mustBeLoggedIn") }, 401);
            }

            if (!can(role, permission)) {
                return c.json({ success: false, message: getAuthMiddlewareMessage(locale, "noPermission") }, 403);
            }

            return await next();
        };
    };
}
