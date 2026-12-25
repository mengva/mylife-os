import { Hono } from "hono";
import { getCookie } from "hono/cookie";
import type { AppEnv } from "@/server/server/trpc/trpc.context";
import { getMediaMessage } from "@/server/locales/media/locale.media";
import { UserAuthMiddlewareHelper } from "@/server/utils/util.authMiiddleware";
import { AUTH_TOKEN_NAME } from "@/server/utils/util.variable";
import { AuthError } from "@/server/modules/auth/core/error/auth.error";
import { CONTACT_PHOTO_CACHE_SECONDS, isValidContactPhotoLink } from "../media.contactPhotoLink";
import { MediaServices } from "../media.services";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const mediaRouter = new Hono<AppEnv>();

/**
 * A contact's photo, for its owner only. Needs the session cookie and a link from
 * toContactPhotoUrl. Every refusal after sign-in looks the same (404), so it does not tell
 * whether a photo exists.
 */
mediaRouter.get("/contacts/:assetId", async (c) => {
    const locale = c.get("locale");
    const refuse = (status: 401 | 404 | 503, message: string) => {
        c.header("Cache-Control", "no-store");
        return c.json({ success: false, message }, status);
    };

    let userId: string;
    try {
        userId = await UserAuthMiddlewareHelper.requireSessionCookie(getCookie(c, AUTH_TOKEN_NAME), locale);
    } catch (error) {
        if (error instanceof AuthError) return refuse(401, error.message);
        throw error;
    }

    const assetId = c.req.param("assetId");
    const link = { expires: c.req.query("expires"), signature: c.req.query("signature") };
    if (!UUID.test(assetId) || !isValidContactPhotoLink(userId, assetId, link)) {
        return refuse(404, getMediaMessage(locale, "assetNotFound"));
    }

    const photo = await MediaServices.readContactPhoto(userId, assetId);
    if (photo === null) return refuse(404, getMediaMessage(locale, "assetNotFound"));
    if (photo === "unavailable") return refuse(503, getMediaMessage(locale, "storageUnavailable"));

    // Only this browser may keep it, and not for another session (Vary).
    c.header("Cache-Control", `private, max-age=${CONTACT_PHOTO_CACHE_SECONDS}`);
    c.header("Vary", "Cookie", { append: true });
    c.header("Content-Type", "image/webp");
    return c.body(photo);
});

export default mediaRouter;
