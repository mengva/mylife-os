import { describe, expect, it } from "bun:test";

await import("@/server/config/config.env");
const [{ isValidChatMediaLink, toChatThumbnailUrl, toChatMediaUrl }, { isValidReceiptLink, toReceiptUrl }] = await Promise.all([
    import("./media.chatLink"),
    import("./media.receiptLink"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const IMAGE = "66666666-6666-4666-8666-666666666666";
const HOUR = 60 * 60 * 1000;
const NOW = 1_000 * HOUR + 5 * 60 * 1000;
const linkOf = (url: string) => Object.fromEntries(new URL(url, "https://app.test").searchParams);

describe("chat media links", () => {
    it("are valid for one viewer and file for one to two hours, in both sizes", () => {
        for (const url of [toChatMediaUrl(USER, IMAGE, NOW), toChatThumbnailUrl(USER, IMAGE, NOW)]) {
            expect(url).toStartWith(`/media/chat/${IMAGE}?`);
            expect(isValidChatMediaLink(USER, IMAGE, linkOf(url), NOW + HOUR)).toBe(true);
            expect(isValidChatMediaLink(USER, IMAGE, linkOf(url), NOW + 2 * HOUR)).toBe(false);
            expect(isValidChatMediaLink(OTHER, IMAGE, linkOf(url), NOW)).toBe(false);
            expect(isValidChatMediaLink(USER, OTHER, linkOf(url), NOW)).toBe(false);
        }
    });

    it("do not work as receipt links, nor the other way round", () => {
        expect(isValidReceiptLink(USER, IMAGE, linkOf(toChatMediaUrl(USER, IMAGE, NOW)), NOW)).toBe(false);
        expect(isValidChatMediaLink(USER, IMAGE, linkOf(toReceiptUrl(USER, IMAGE, NOW)), NOW)).toBe(false);
    });
});
