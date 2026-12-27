import { Hono, type Context } from "hono";
import { getCookie } from "hono/cookie";
import type { AppEnv } from "@/server/server/trpc/trpc.context";
import { getMediaMessage } from "@/server/locales/media/locale.media";
import { UserAuthMiddlewareHelper } from "@/server/utils/util.authMiiddleware";
import { AUTH_TOKEN_NAME } from "@/server/utils/util.variable";
import { AuthError } from "@/server/modules/auth/core/error/auth.error";
import { isValidContactPhotoLink } from "../media.contactPhotoLink";
import { PRIVATE_IMAGE_CACHE_SECONDS, type PrivateLinkQuery } from "../media.privateLink";
import { isValidReceiptLink } from "../media.receiptLink";
import { MediaServices, type PrivateImage } from "../media.services";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const mediaRouter = new Hono<AppEnv>();

/**
 * Sends a private image to its owner only. Needs the session cookie and a link from
 * media.privateLink. Every refusal after sign-in looks the same (404), so it does not tell
 * whether an image exists.
 */
const sendPrivateImage = async (
    c: Context<AppEnv>,
    isValidLink: (userId: string, assetId: string, link: PrivateLinkQuery) => boolean,
    read: (userId: string, assetId: string) => Promise<PrivateImage>
) => {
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

    const assetId = c.req.param("assetId") ?? "";
    const link = { expires: c.req.query("expires"), signature: c.req.query("signature") };
    if (!UUID.test(assetId) || !isValidLink(userId, assetId, link)) {
        return refuse(404, getMediaMessage(locale, "assetNotFound"));
    }

    const image = await read(userId, assetId);
    if (image === null) return refuse(404, getMediaMessage(locale, "assetNotFound"));
    if (image === "unavailable") return refuse(503, getMediaMessage(locale, "storageUnavailable"));

    // Only this browser may keep it, and not for another session (Vary).
    c.header("Cache-Control", `private, max-age=${PRIVATE_IMAGE_CACHE_SECONDS}`);
    c.header("Vary", "Cookie", { append: true });
    c.header("Content-Type", "image/webp");
    return c.body(image);
};

/** A contact's photo. */
mediaRouter.get("/contacts/:assetId", (c) =>
    sendPrivateImage(c, isValidContactPhotoLink, (userId, assetId) => MediaServices.readContactPhoto(userId, assetId))
);

/** A receipt of a transaction: the whole image, or a small square with ?size=thumbnail. */
mediaRouter.get("/receipts/:assetId", (c) =>
    sendPrivateImage(c, isValidReceiptLink, (userId, assetId) =>
        MediaServices.readReceipt(userId, assetId, c.req.query("size") === "thumbnail")
    )
);

export default mediaRouter;
