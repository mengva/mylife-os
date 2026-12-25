import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/server/config/config.env";

// Links to contact photos. An <img> cannot send the device signature, so a signed request
// (tRPC) gives out a short-lived link, and GET /media/contacts/:assetId also checks the session.

const HOUR_MS = 60 * 60 * 1000;

/** Browsers may keep a photo this long. */
export const CONTACT_PHOTO_CACHE_SECONDS = 60 * 60;

const sign = (userId: string, assetId: string, expires: string): string => {
    // Its own key, so a signature made for something else with SESSION_SECRET never fits here.
    const key = createHmac("sha256", env("SESSION_SECRET")).update("contact-photo-link").digest();
    return createHmac("sha256", key).update(`${userId}:${assetId}:${expires}`).digest("base64url");
};

/**
 * The path of a contact photo for its owner, on the web app's own origin (it forwards /media
 * to the API). Works for one to two hours. It is the same within an hour, so the browser can
 * reuse the photo.
 */
export const toContactPhotoUrl = (userId: string, assetId: string, now: number = Date.now()): string => {
    const expires = String((Math.floor(now / HOUR_MS) + 2) * HOUR_MS);
    return `/media/contacts/${assetId}?expires=${expires}&signature=${sign(userId, assetId, expires)}`;
};

/** True for a link made for this user and photo that has not expired. */
export const isValidContactPhotoLink = (
    userId: string,
    assetId: string,
    link: { expires?: string; signature?: string },
    now: number = Date.now()
): boolean => {
    if (!link.expires || !link.signature) return false;
    const expected = Buffer.from(sign(userId, assetId, link.expires));
    const received = Buffer.from(link.signature);
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) return false;
    return Number(link.expires) > now;
};
