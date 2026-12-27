import { describe, expect, it } from "bun:test";
import { money } from "@/server/utils/util.testHelpers";
import { errorOf, fakeDb } from "./trash.test.utils";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ receiptHandler }, { readSnapshot, writeSnapshot, SNAPSHOT_VERSION }, { getSettingsMessage }] = await Promise.all([
    import("./trash.handlers.finance"),
    import("./trash.snapshot"),
    import("@/server/locales/settings/locale.settings"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const actor = { userId: USER, locale: "lo" as const, ipAddress: null, userAgent: null };
const at = new Date("2026-12-01T00:00:00.000Z");
const attachment = { id: "r1", userId: USER, transactionId: "t1", assetId: "file", createdAt: at };
const found = {
    ...attachment,
    asset: { fileName: "bill.jpg" },
    transaction: { type: "EXPENSE", amount: money("12.50"), note: "Lunch", transactionAt: at, account: { currencyCode: "USD" } },
};
/** The rows go through JSON between a delete and a restore. */
const snapshot = readSnapshot(JSON.parse(JSON.stringify(writeSnapshot({ attachment }))), SNAPSHOT_VERSION) as { attachment: typeof attachment };
const conflict = (key: Parameters<typeof getSettingsMessage>[1]) => ({ code: "CONFLICT", message: getSettingsMessage("lo", key) });

const owned = () => ({ count: 1 });
const restoreInto = async (answers: Parameters<typeof fakeDb>[0]) => {
    const fake = fakeDb(answers);
    const error = await errorOf(receiptHandler.restore(fake.db, actor, snapshot));
    return { fake, error };
};

describe("trash: receipt", () => {
    it("deletes only the user's receipt, keeps its transaction and releases the file without removing it", async () => {
        const fake = fakeDb({ "transactionAttachment.findFirst": () => found });
        const captured = await receiptHandler.capture(fake.db, USER, "r1");
        expect(fake.args("transactionAttachment.findFirst")[0]).toMatchObject({ where: { id: "r1", userId: USER } });
        expect(fake.writes()).toEqual(["transactionAttachment.delete", "mediaAsset.updateMany"]);
        expect(fake.args("mediaAsset.updateMany")[0]).toMatchObject({ where: { id: { in: ["file"] } }, data: { status: "DELETED" } });
        expect(captured).toEqual({
            entityId: "r1",
            summary: { fileName: "bill.jpg", type: "EXPENSE", amount: 12.5, currencyCode: "USD", note: "Lunch", date: "2026-12-01" },
            snapshot: { attachment },
        } as never);
    });

    it("finds nothing for another user's receipt, and writes nothing", async () => {
        const fake = fakeDb();
        expect(await receiptHandler.capture(fake.db, USER, "r1")).toBeNull();
        expect(fake.writes()).toEqual([]);
    });

    it("comes back on its transaction with its file", async () => {
        const { fake, error } = await restoreInto({
            "transaction.updateMany": owned, "transactionAttachment.count": () => 4, "mediaAsset.findMany": () => [{ id: "file" }],
        });
        expect(error).toBeNull();
        expect(fake.args("transaction.updateMany")[0]).toMatchObject({ where: { id: "t1", userId: USER } });
        expect(fake.args("mediaAsset.updateMany")[0]).toMatchObject({ data: { status: "READY", deletedAt: null } });
        expect(fake.args("transactionAttachment.create")).toEqual([{ data: attachment }]);
    });

    it("asks to restore a deleted transaction first", async () => {
        const { fake, error } = await restoreInto({ "transaction.updateMany": () => ({ count: 0 }) });
        expect(error).toMatchObject(conflict("trashRestoreReceiptTransactionMissing"));
        expect(fake.args("transactionAttachment.create")).toEqual([]);
    });

    it("keeps the limit of 5, counted while the transaction is locked", async () => {
        const { fake, error } = await restoreInto({ "transaction.updateMany": owned, "transactionAttachment.count": () => 5 });
        expect(error).toMatchObject(conflict("trashRestoreReceiptLimit"));
        expect(fake.names()).toEqual(["transaction.updateMany", "transactionAttachment.count"]);
    });

    it("says so when the image is no longer in storage", async () => {
        const { fake, error } = await restoreInto({ "transaction.updateMany": owned });
        expect(error).toMatchObject(conflict("trashRestoreReceiptFileMissing"));
        expect(fake.args("transactionAttachment.create")).toEqual([]);
    });
});
