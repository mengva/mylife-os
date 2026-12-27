import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/server/config/config.env";

// Links to private images. An <img> cannot send the device signature, so a signed request
// (tRPC) gives out a short-lived link, and GET /media/<folder>/:assetId also checks the session.

const HOUR_MS = 60 * 60 * 1000;

/** Browsers may keep a private image this long. */
export const PRIVATE_IMAGE_CACHE_SECONDS = 60 * 60;

export interface PrivateLinkQuery {
    expires?: string;
    signature?: string;
}

/** Makes and checks the links of one folder under /media. `purpose` keeps its signatures apart from every other use. */
export const createPrivateLinks = (folder: string, purpose: string) => {
    const sign = (userId: string, assetId: string, expires: string): string => {
        // Its own key, so a signature made for something else with SESSION_SECRET never fits here.
        const key = createHmac("sha256", env("SESSION_SECRET")).update(purpose).digest();
        return createHmac("sha256", key).update(`${userId}:${assetId}:${expires}`).digest("base64url");
    };

    return {
        /**
         * The path of an image for its owner, on the web app's own origin (it forwards /media
         * to the API). Works for one to two hours. It is the same within an hour, so the browser
         * can reuse the image.
         */
        toUrl: (userId: string, assetId: string, now: number = Date.now()): string => {
            const expires = String((Math.floor(now / HOUR_MS) + 2) * HOUR_MS);
            return `/media/${folder}/${assetId}?expires=${expires}&signature=${sign(userId, assetId, expires)}`;
        },

        /** True for a link made for this user and image that has not expired. */
        isValid: (userId: string, assetId: string, link: PrivateLinkQuery, now: number = Date.now()): boolean => {
            if (!link.expires || !link.signature) return false;
            const expected = Buffer.from(sign(userId, assetId, link.expires));
            const received = Buffer.from(link.signature);
            if (received.length !== expected.length || !timingSafeEqual(received, expected)) return false;
            return Number(link.expires) > now;
        },
    };
};
