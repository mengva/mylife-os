import { describe, expect, it } from "bun:test";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ TRASH_HANDLERS }, { readSnapshot, writeSnapshot, SNAPSHOT_VERSION }, { TRASH_ENTITIES }] = await Promise.all([
    import("./trash.handlers"),
    import("./trash.snapshot"),
    import("@workspace/shared/schema/settings"),
]);

/** What a delete forever removes from storage. The rows go through JSON, like in the trash. */
const filesOf = (entity: (typeof TRASH_ENTITIES)[number], snapshot: unknown) =>
    TRASH_HANDLERS[entity].files?.(readSnapshot(JSON.parse(JSON.stringify(writeSnapshot(snapshot))), SNAPSHOT_VERSION));

const paid = (...assetIds: string[]) => ({ transaction: { id: "t" }, attachments: assetIds.map((assetId) => ({ id: "f", assetId })) });

describe("the stored files of a trash item", () => {
    it("are the photo or video, the receipt, and the photo of a contact", () => {
        expect(filesOf("galleryItem", { item: { assetId: "photo" } })).toEqual(["photo"]);
        expect(filesOf("receipt", { attachment: { assetId: "receipt" } })).toEqual(["receipt"]);
        expect(filesOf("contact", { contact: { avatarAssetId: "face" }, debtIds: [] })).toEqual(["face"]);
        expect(filesOf("contact", { contact: { avatarAssetId: null }, debtIds: [] })).toEqual([]);
    });

    it("are the cover and every audio file of a song, or the one audio file", () => {
        const audios = [{ assetId: "demo" }, { assetId: "master" }];
        expect(filesOf("song", { song: { coverAssetId: "cover" }, audios })).toEqual(["cover", "demo", "master"]);
        expect(filesOf("song", { song: { coverAssetId: null }, audios: [] })).toEqual([]);
        expect(filesOf("audio", { audio: { assetId: "demo" }, playlistItems: [] })).toEqual(["demo"]);
    });

    it("are the receipts of a transaction, also when a debt or savings goal took it along", () => {
        expect(filesOf("transaction", paid("r1", "r2"))).toEqual(["r1", "r2"]);
        expect(filesOf("debt", { transactions: [paid("r1"), paid(), paid("r2")] })).toEqual(["r1", "r2"]);
        expect(filesOf("debtPayment", { transaction: paid("r1") })).toEqual(["r1"]);
        expect(filesOf("savingsGoal", { transactions: [paid("r1")] })).toEqual(["r1"]);
        expect(filesOf("savingsGoal", {})).toEqual([]);
        expect(filesOf("savingsContribution", { transaction: paid("r1") })).toEqual(["r1"]);
        expect(filesOf("savingsContribution", {})).toEqual([]);
    });

    it("of an old receipt are found by its own file columns", () => {
        const old = { id: "f", storageKey: "k", fileName: "a.jpg", mimeType: "image/jpeg", sizeBytes: 5n, createdAt: new Date(0) };
        expect(filesOf("transaction", { attachments: [old, { id: "g" }] })).toEqual([
            { storageKey: "k", fileName: "a.jpg", mimeType: "image/jpeg", sizeBytes: 5n, createdAt: new Date(0), isPrivate: true },
        ]);
    });

    it("are not the ones of songs in a playlist: those stay", () => {
        const without = TRASH_ENTITIES.filter((entity) => !TRASH_HANDLERS[entity].files);
        expect(without).toEqual([
            "journalDay", "transfer", "account", "category", "activity", "goal", "habit", "learning", "categoryBudget", "recurringExpense", "playlist",
        ]);
    });
});
