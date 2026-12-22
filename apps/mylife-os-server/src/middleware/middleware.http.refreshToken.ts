import { Context as HonoContext } from "hono";
import { getCookie } from "hono/cookie";
import type { Locale } from "../server/trpc/trpc.context";
import { AUTH_TOKEN_NAME } from "../utils/util.variable";
import { HandlerSuccess } from "../utils/util.handleSuccess";
import { getSecurityMessage } from "../locales/auth/locale.auth.security";
import { SessionHelper } from "../utils/util.session";

/**
 * Legacy RefreshTokenMiddleware updated for opaque UserSession tokens.
 * Never mints JWTs or overwrites HttpOnly session cookies without CookieHelper options.
 */
export class RefreshTokenMiddleware {
    public static async refreshToken(
        rawToken: string,
        _currentDeviceFingerprint?: string,
        currentUA?: string
    ) {
        const session = await SessionHelper.findActiveSessionByToken(rawToken);
        if (
            !session ||
            !session.user ||
            !session.user.isActive ||
            session.user.deletedAt !== null ||
            !session.device ||
            !session.device.isTrusted ||
            session.device.revokedAt !== null
        ) {
            return { action: "ERROR" as const, token: rawToken, role: null };
        }

        await SessionHelper.touchSessionAndDevice(session.id, session.device.id, currentUA);
        return { action: "NONE" as const, token: rawToken, role: session.user.role };
    }

    public static async refreshUserToken(ctx: HonoContext, locale?: Locale) {
        const rawToken = getCookie(ctx, AUTH_TOKEN_NAME);
        if (!rawToken) {
            return;
        }
        const currentUA = ctx.req.header("user-agent") || "";
        await this.refreshToken(rawToken, undefined, currentUA);
        return HandlerSuccess.success(getSecurityMessage(locale, 'tokenStillValid'));
    }
}
