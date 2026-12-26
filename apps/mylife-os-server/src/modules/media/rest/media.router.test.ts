import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { createPatcher } from "@/server/utils/util.testHelpers";

// Requests go through the real app; only the session, the table and storage are replaced.
await import("@/server/config/config.env");
const [
    { default: app },
    { RateLimiterMiddleware },
    { SessionHelper },
    { MediaRepository: Repo },
    { MediaStorage },
    { toContactPhotoUrl },
    { toReceiptThumbnailUrl, toReceiptUrl },
    { getMediaMessage },
] = await Promise.all([
    import("@/server/server/app"),
    import("@/server/middleware/middleware.http.rateLimit"),
    import("@/server/utils/util.session"),
    import("../media.repository"),
    import("../media.storage"),
    import("../media.contactPhotoLink"),
    import("../media.receiptLink"),
    import("@/server/locales/media/locale.media"),
]);

const OWNER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const PHOTO = "66666666-6666-4666-8666-666666666666";
const RECEIPT = "77777777-7777-4777-8777-777777777777";
const BYTES = new Uint8Array([1, 2, 3]);

const { patch, restore } = createPatcher();
type Session = { user: { id: string; isActive: boolean; deletedAt: Date | null }; device: { isTrusted: boolean; revokedAt: Date | null } | null };
const session = (id: string): Session => ({ user: { id, isActive: true, deletedAt: null }, device: { isTrusted: true, revokedAt: null } });
let sessions: Record<string, Session>;
let readImage: ReturnType<typeof mock<(...args: unknown[]) => Promise<ArrayBuffer | null>>>;
let log: ReturnType<typeof mock<(...args: unknown[]) => void>>;
let limiterKeys: string[];

beforeEach(() => {
    sessions = { owner: session(OWNER), other: session(OTHER) };
    limiterKeys = [];
    patch(RateLimiterMiddleware, "store", {
        pipeline: () => ({ pttl: () => 0, expire: () => 0, incrby: (key: string) => limiterKeys.push(key), exec: async () => [1, 1, 60_000] }),
        set: async () => "OK",
    });
    patch(SessionHelper, "findActiveSessionByToken", async (token: string) => sessions[token] ?? null);
    patch(Repo, "findContactPhoto", async (userId: string, id: string) =>
        userId === OWNER && id === PHOTO ? { storageKey: "app/contacts/u/a", isPrivate: true } : null);
    patch(Repo, "findReceipt", async (userId: string, id: string) =>
        userId === OWNER && id === RECEIPT ? { storageKey: "app/receipts/u/a", isPrivate: true } : null);
    readImage = mock<(...args: unknown[]) => Promise<ArrayBuffer | null>>(async () => BYTES.buffer);
    patch(MediaStorage, "readImage", readImage);
    log = mock<(...args: unknown[]) => void>(() => undefined);
    patch(console, "error", log);
    patch(console, "log", () => undefined);
});
afterEach(restore);

const open = (url: string, token?: string, locale = "en") =>
    app.request(`https://api.mylifeos.test${url}`, {
        headers: { "x-locale": locale, ...(token ? { cookie: `tok_auth=${token}` } : {}) },
    });
const link = toContactPhotoUrl(OWNER, PHOTO);

/** Refused: no photo, nothing asked from storage, and nothing the browser may keep. */
const expectRefused = async (response: Response, status: number) => {
    expect(response.status).toBe(status);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toMatchObject({ success: false, message: expect.any(String) });
    expect(readImage).not.toHaveBeenCalled();
};

describe("GET /media/contacts/:assetId", () => {
    it("sends the photo to its owner, and lets only this browser keep it", async () => {
        const response = await open(link, "owner");
        expect(response.status).toBe(200);
        expect(new Uint8Array(await response.arrayBuffer())).toEqual(BYTES);
        expect(readImage.mock.calls[0]).toEqual(["app/contacts/u/a", 192, true]);
        expect(response.headers.get("content-type")).toBe("image/webp");
        expect(response.headers.get("cache-control")).toBe("private, max-age=3600");
        expect(response.headers.get("vary")).toContain("Cookie");
        expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    });

    it("refuses a visitor who is not signed in, or whose session ended", async () => {
        await expectRefused(await open(link), 401);
        await expectRefused(await open(link, "ended"), 401);
    });

    it("refuses a removed account and a revoked device", async () => {
        sessions.owner!.user.isActive = false;
        await expectRefused(await open(link, "owner"), 401);
        sessions.owner = { ...session(OWNER), device: { isTrusted: true, revokedAt: new Date() } };
        await expectRefused(await open(link, "owner"), 401);
        sessions.owner = { ...session(OWNER), device: null };
        await expectRefused(await open(link, "owner"), 401);
    });

    it("refuses another signed-in user, with the owner's link or their own", async () => {
        await expectRefused(await open(link, "other"), 404);
        await expectRefused(await open(toContactPhotoUrl(OTHER, PHOTO), "other"), 404);
    });

    it("refuses an expired, changed or missing signature and an id that is not a UUID", async () => {
        await expectRefused(await open(toContactPhotoUrl(OWNER, PHOTO, Date.now() - 3 * 60 * 60 * 1000), "owner"), 404);
        await expectRefused(await open(`${link}x`, "owner"), 404);
        await expectRefused(await open(`/media/contacts/${PHOTO}`, "owner"), 404);
        await expectRefused(await open(toContactPhotoUrl(OWNER, "not-a-uuid"), "owner"), 404);
    });

    it("answers 404 when the file is gone from storage", async () => {
        readImage.mockImplementation(async () => null);
        expect((await open(link, "owner")).status).toBe(404);
    });

    it("hides why storage failed (en + lo)", async () => {
        readImage.mockImplementation(async () => { throw new Error("Storage answered 500 for an image"); });
        for (const locale of ["en", "lo"] as const) {
            const response = await open(link, "owner", locale);
            expect(response.status).toBe(503);
            expect(await response.json()).toEqual({ success: false, message: getMediaMessage(locale, "storageUnavailable") });
        }
        expect(log).toHaveBeenCalled();
    });

    it("counts photos apart from the API limit", async () => {
        await open(link, "owner");
        expect(limiterKeys).toHaveLength(1);
        expect(limiterKeys[0]).toStartWith("ratelimit:media:");
    });
});

describe("GET /media/receipts/:assetId", () => {
    const receipt = toReceiptUrl(OWNER, RECEIPT);

    it("sends the whole receipt, or a small square, to its owner", async () => {
        const response = await open(receipt, "owner");
        expect(response.status).toBe(200);
        expect(new Uint8Array(await response.arrayBuffer())).toEqual(BYTES);
        expect(response.headers.get("content-type")).toBe("image/webp");
        expect(response.headers.get("cache-control")).toBe("private, max-age=3600");
        expect(response.headers.get("vary")).toContain("Cookie");
        expect((await open(toReceiptThumbnailUrl(OWNER, RECEIPT), "owner")).status).toBe(200);
        expect(readImage.mock.calls).toEqual([["app/receipts/u/a", 1600, true, "whole"], ["app/receipts/u/a", 192, true]]);
    });

    it("refuses a visitor who is not signed in", async () => {
        await expectRefused(await open(receipt), 401);
        await expectRefused(await open(receipt, "ended"), 401);
    });

    it("refuses another signed-in user, with the owner's link or their own", async () => {
        await expectRefused(await open(receipt, "other"), 404);
        await expectRefused(await open(toReceiptUrl(OTHER, RECEIPT), "other"), 404);
    });

    it("refuses an expired, changed or missing signature, a contact photo's link and an id that is not a UUID", async () => {
        await expectRefused(await open(toReceiptUrl(OWNER, RECEIPT, Date.now() - 3 * 60 * 60 * 1000), "owner"), 404);
        await expectRefused(await open(`${receipt}x`, "owner"), 404);
        await expectRefused(await open(`/media/receipts/${RECEIPT}`, "owner"), 404);
        await expectRefused(await open(toContactPhotoUrl(OWNER, RECEIPT).replace("/contacts/", "/receipts/"), "owner"), 404);
        await expectRefused(await open(toReceiptUrl(OWNER, "not-a-uuid"), "owner"), 404);
    });

    it("answers 404 when the file is gone and 503 when storage fails, without saying why", async () => {
        readImage.mockImplementation(async () => null);
        expect((await open(receipt, "owner")).status).toBe(404);
        readImage.mockImplementation(async () => { throw new Error("Storage answered 500 for an image"); });
        const response = await open(receipt, "owner", "lo");
        expect(response.status).toBe(503);
        expect(await response.json()).toEqual({ success: false, message: getMediaMessage("lo", "storageUnavailable") });
    });
});
