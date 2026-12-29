import { Hono, type Context } from "hono";
import { getCookie } from "hono/cookie";
import type { AppEnv } from "@/server/server/trpc/trpc.context";
import { getMediaMessage } from "@/server/locales/media/locale.media";
import { UserAuthMiddlewareHelper } from "@/server/utils/util.authMiiddleware";
import { AUTH_TOKEN_NAME } from "@/server/utils/util.variable";
import { AuthError } from "@/server/modules/auth/core/error/auth.error";
import { isValidChatMediaLink } from "../media.chatLink";
import { isValidContactPhotoLink } from "../media.contactPhotoLink";
import { PRIVATE_IMAGE_CACHE_SECONDS, type PrivateLinkQuery } from "../media.privateLink";
import { isValidReceiptLink } from "../media.receiptLink";
import { MediaServices, type MediaDownload, type PrivateImage } from "../media.services";
import { isValidSongLink } from "../media.songLink";
import { attachmentHeader } from "../media.utils";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const mediaRouter = new Hono<AppEnv>();

type LinkCheck = (userId: string, assetId: string, link: PrivateLinkQuery) => boolean;

/** Every refusal after sign-in looks the same (404), so it does not tell whether a file exists. */
const refuse = (c: Context<AppEnv>, status: 401 | 404 | 503, message: string) => {
    c.header("Cache-Control", "no-store");
    return c.json({ success: false, message }, status);
};

/** Who is asking for which file: needs the session cookie and a link from media.privateLink. Else the refusal. */
const openPrivateLink = async (c: Context<AppEnv>, isValidLink: LinkCheck): Promise<{ userId: string; assetId: string } | Response> => {
    const locale = c.get("locale");

    let userId: string;
    try {
        userId = await UserAuthMiddlewareHelper.requireSessionCookie(getCookie(c, AUTH_TOKEN_NAME), locale);
    } catch (error) {
        if (error instanceof AuthError) return refuse(c, 401, error.message);
        throw error;
    }

    const assetId = c.req.param("assetId") ?? "";
    const link = { expires: c.req.query("expires"), signature: c.req.query("signature") };
    if (!UUID.test(assetId) || !isValidLink(userId, assetId, link)) {
        return refuse(c, 404, getMediaMessage(locale, "assetNotFound"));
    }
    return { userId, assetId };
};

/** Only this browser may keep the file, and not for another session (Vary). */
const allowPrivateCache = (c: Context<AppEnv>) => {
    c.header("Cache-Control", `private, max-age=${PRIVATE_IMAGE_CACHE_SECONDS}`);
    c.header("Vary", "Cookie", { append: true });
};

const sendImage = (c: Context<AppEnv>, image: ArrayBuffer) => {
    allowPrivateCache(c);
    c.header("Content-Type", "image/webp");
    return c.body(image);
};

/** Sends a private image to its owner only. */
const sendPrivateImage = async (
    c: Context<AppEnv>,
    isValidLink: LinkCheck,
    read: (userId: string, assetId: string) => Promise<PrivateImage>
) => {
    const link = await openPrivateLink(c, isValidLink);
    if (link instanceof Response) return link;

    const image = await read(link.userId, link.assetId);
    if (image === null) return refuse(c, 404, getMediaMessage(c.get("locale"), "assetNotFound"));
    if (image === "unavailable") return refuse(c, 503, getMediaMessage(c.get("locale"), "storageUnavailable"));
    return sendImage(c, image);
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

/** One part of a file, as browsers ask for it. Anything else is ignored, and the whole file is sent. */
const RANGE = /^bytes=(?:\d+-\d*|-\d+)$/;

/** Sends the original file, to be saved on the device. Not kept by the browser: it can be large. */
const sendDownload = (c: Context<AppEnv>, download: MediaDownload) => {
    if (download === null) return refuse(c, 404, getMediaMessage(c.get("locale"), "assetNotFound"));
    if (download === "unavailable") return refuse(c, 503, getMediaMessage(c.get("locale"), "storageUnavailable"));

    const { file, contentType, fileName } = download;
    c.header("Cache-Control", "no-store");
    c.header("Content-Type", contentType);
    c.header("Content-Disposition", attachmentHeader(fileName));
    if (file.contentLength) c.header("Content-Length", file.contentLength);
    return c.body(file.body, 200);
};

/** An audio file of a song, to save on the device: only for its owner. */
mediaRouter.get("/songs/:assetId", async (c) => {
    const link = await openPrivateLink(c, isValidSongLink);
    if (link instanceof Response) return link;
    return sendDownload(c, await MediaServices.openSongDownload(link.userId, link.assetId));
});

/**
 * A photo or video of a chat, for the people in it, or of the user's own library. A photo is whole, or a
 * small square with ?size=thumbnail; of a video the browser may ask for a part, to jump in it.
 * With ?download=1 it is the original file, only for the one who has it in their library.
 */
mediaRouter.get("/chat/:assetId", async (c) => {
    const link = await openPrivateLink(c, isValidChatMediaLink);
    if (link instanceof Response) return link;
    if (c.req.query("download") === "1") return sendDownload(c, await MediaServices.openDownload(link.userId, link.assetId));

    const range = c.req.header("range");
    const media = await MediaServices.readChatFile(link.userId, link.assetId, {
        thumbnail: c.req.query("size") === "thumbnail",
        range: range && RANGE.test(range) ? range : undefined,
    });
    if (media === null) return refuse(c, 404, getMediaMessage(c.get("locale"), "assetNotFound"));
    if (media === "unavailable") return refuse(c, 503, getMediaMessage(c.get("locale"), "storageUnavailable"));
    if (media === "range") return c.body(null, 416);
    if ("image" in media) return sendImage(c, media.image);

    const { status, body, contentLength, contentRange } = media.video;
    allowPrivateCache(c);
    c.header("Content-Type", media.contentType);
    c.header("Accept-Ranges", "bytes");
    if (contentLength) c.header("Content-Length", contentLength);
    if (contentRange) c.header("Content-Range", contentRange);
    return c.body(body, status);
});

export default mediaRouter;
