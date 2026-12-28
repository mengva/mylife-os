import { describe, expect, it } from "bun:test";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ describeProcedures }, { getGalleryMessage }, { GalleryServices: Gallery }, { getGalleryValidation }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/gallery/locale.gallery"),
    import("../gallery.services"),
    import("@workspace/shared/schema/gallery"),
]);

const ID = "55555555-5555-4555-8555-555555555555";

describeProcedures(
    "gallery router",
    [
        {
            path: "gallery.list", service: Gallery, method: "list",
            input: { kind: "VIDEO", favoritesOnly: true, limit: 24 }, invalid: { kind: "AUDIO" },
        },
        {
            path: "gallery.createUpload", service: Gallery, method: "createUpload",
            input: { fileName: "trip.mp4", mimeType: "video/mp4", sizeBytes: 2048 },
            invalid: { fileName: "page.html", mimeType: "text/html", sizeBytes: 2048 },
        },
        {
            path: "gallery.add", service: Gallery, method: "add", message: "itemAdded",
            input: { assetId: ID, takenAt: "2026-12-01T08:00:00.000Z" }, invalid: { assetId: "x" },
        },
        {
            path: "gallery.update", service: Gallery, method: "update", message: "itemUpdated",
            input: { id: ID, caption: "ວັງວຽງ", isFavorite: true }, invalid: { id: ID },
        },
        {
            path: "gallery.remove", service: Gallery, method: "remove", message: "itemDeleted",
            input: { id: ID }, invalid: {}, args: (input) => [input.id],
        },
    ],
    { get: getGalleryMessage as never, logTag: "[gallery]" }
);

describe("shared gallery schema", () => {
    const lo = getGalleryValidation("lo");
    const update = (values: object) => lo.zodValidationUpdateGalleryItem.safeParse({ id: ID, ...values });
    const problem = (result: ReturnType<typeof update>) => result.error?.issues[0]?.message;

    it("lists everything, 24 at a time, unless asked otherwise", () => {
        expect(lo.zodValidationListGallery.parse({})).toEqual({ limit: 24, favoritesOnly: false });
    });

    it("keeps a caption within 500 characters and without HTML; null removes it", () => {
        expect(update({ caption: "ກ".repeat(500) }).success).toBe(true);
        expect(problem(update({ caption: "ກ".repeat(501) }))).toBe("ຄຳບັນຍາຍ ຕ້ອງບໍ່ເກີນ 500 ຕົວອັກສອນ");
        expect(update({ caption: "<b>x</b>" }).success).toBe(false);
        expect(update({ caption: null }).success).toBe(true);
    });

    it("refuses a date taken in the future or one that is not a date", () => {
        expect(update({ takenAt: new Date().toISOString() }).success).toBe(true);
        expect(problem(update({ takenAt: new Date(Date.now() + 86_400_000).toISOString() }))).toBe("ວັນທີຖ່າຍ ຕ້ອງບໍ່ແມ່ນອະນາຄົດ");
        expect(problem(update({ takenAt: "yesterday" }))).toBe("ວັນທີຖ່າຍ ບໍ່ແມ່ນວັນທີ ແລະ ເວລາທີ່ຖືກຕ້ອງ");
    });

    it("needs something to change, and refuses fields that are not the user's to set", () => {
        expect(problem(update({}))).toBe("ບໍ່ມີຫຍັງຕ້ອງປ່ຽນ");
        expect(update({ isFavorite: true, userId: ID }).success).toBe(false);
    });
});
