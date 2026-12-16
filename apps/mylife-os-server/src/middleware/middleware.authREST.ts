import { TRPCError } from "@trpc/server";
import type { Context as HonoContext, MiddlewareHandler } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { AppEnv } from "@/server/server/trpc/trpc.context";
import type { UserRoleDto } from "@/server/interfaces/interface.constants";
import { getAuthMiddlewareMessage } from "@/server/locales/auth/locale.auth.middleware";
import { buildAuthContextFromRequest } from "@/server/modules/auth/core/context/auth.context";
import { RequireAuthParams, UserAuthMiddlewareHelper } from "@/server/utils/util.authMiiddleware";
import { ERROR_MAP } from "@/server/utils/util.errorMapper";

/**
 * Maps a TRPCError (or unknown error) thrown by UserAuthMiddlewareHelper
 * to an HTTP status code using ERROR_MAP.
 */
function handleMiddlewareError(c: HonoContext<AppEnv>, error: unknown) {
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

            return await next();
        } catch (error) {
            return handleMiddlewareError(c, error);
        }
    };

    public static hasRole = (allowedRoles: UserRoleDto[]): MiddlewareHandler<AppEnv> => {
        return async (c, next) => {
            const userInfo = c.get("userInfo");
            const locale = c.get("locale");

            if (!userInfo?.userId) {
                return c.json(
                    {
                        success: false,
                        message: getAuthMiddlewareMessage(locale, "mustBeLoggedIn"),
                    },
                    401
                );
            }

            if (!allowedRoles.includes(userInfo.role)) {
                return c.json(
                    {
                        success: false,
                        message: getAuthMiddlewareMessage(locale, "noPermission"),
                    },
                    403
                );
            }

            return await next();
        };
    };
}
