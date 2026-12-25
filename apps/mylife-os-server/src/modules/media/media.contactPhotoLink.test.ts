import { describe, expect, it } from "bun:test";

await import("@/server/config/config.env");
const { isValidContactPhotoLink, toContactPhotoUrl } = await import("./media.contactPhotoLink");

const USER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const PHOTO = "66666666-6666-4666-8666-666666666666";
const HOUR = 60 * 60 * 1000;
const NOW = 1_000 * HOUR + 5 * 60 * 1000;

const linkOf = (url: string) => Object.fromEntries(new URL(url, "https://app.test").searchParams);

describe("contact photo links", () => {
    const url = toContactPhotoUrl(USER, PHOTO, NOW);

    it("point at the photo on this site and are valid for their owner", () => {
        expect(url).toStartWith(`/media/contacts/${PHOTO}?`);
        expect(isValidContactPhotoLink(USER, PHOTO, linkOf(url), NOW)).toBe(true);
    });

    it("stay the same within an hour, so the browser can reuse the photo", () => {
        expect(toContactPhotoUrl(USER, PHOTO, NOW + 50 * 60 * 1000)).toBe(url);
        expect(toContactPhotoUrl(USER, PHOTO, NOW + HOUR)).not.toBe(url);
    });

    it("work for at least one hour and stop within two", () => {
        expect(isValidContactPhotoLink(USER, PHOTO, linkOf(url), NOW + HOUR)).toBe(true);
        expect(isValidContactPhotoLink(USER, PHOTO, linkOf(url), NOW + 2 * HOUR)).toBe(false);
    });

    it("are refused for another user, another photo or a changed value", () => {
        const link = linkOf(url);
        expect(isValidContactPhotoLink(OTHER, PHOTO, link, NOW)).toBe(false);
        expect(isValidContactPhotoLink(USER, OTHER, link, NOW)).toBe(false);
        expect(isValidContactPhotoLink(USER, PHOTO, { ...link, expires: String(Number(link.expires) + HOUR) }, NOW)).toBe(false);
        for (const signature of ["", "x", `${link.signature}x`, "ກ".repeat(43)]) {
            expect(isValidContactPhotoLink(USER, PHOTO, { ...link, signature }, NOW)).toBe(false);
        }
        expect(isValidContactPhotoLink(USER, PHOTO, {}, NOW)).toBe(false);
    });
});
