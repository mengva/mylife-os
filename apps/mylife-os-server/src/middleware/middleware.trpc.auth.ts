import { MyContext } from "../server/trpc/trpc.context";
import { t } from "../server/trpc/trpc.procedures";
import { RequireAuthParams, UserAuthMiddlewareHelper } from "../utils/util.authMiiddleware";
import { AUTH_TOKEN_NAME } from "../utils/util.variable";

export class tRPCUserAuthMiddleware {
    private static getAuthContextKeys(ctx: MyContext) {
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
        } as RequireAuthParams;
    }

    public static preventReAuth = t.middleware(async ({ ctx, next }) => {
        await UserAuthMiddlewareHelper.preventReAuth(
            tRPCUserAuthMiddleware.getAuthContextKeys(ctx)
        );
        return next();
    });

    public static requireAuth = t.middleware(async ({ ctx, next }) => {
        const authData = await UserAuthMiddlewareHelper.requireAuth(
            tRPCUserAuthMiddleware.getAuthContextKeys(ctx)
        );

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
    });
}
