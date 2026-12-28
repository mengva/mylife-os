import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [
    { FinanceAttachmentsServices: Attachments },
    { FinanceAttachmentsRepository: Repo },
    { MediaRepository },
    { MediaStorage },
    { MEDIA_RECEIPT_MAX_BYTES },
    { TRANSACTION_MAX_ATTACHMENTS, getFinanceTransactionsValidation },
    { TrashServices },
    { getFinanceMessage },
    { isValidReceiptLink },
    { prisma },
] = await Promise.all([
    import("./attachments.services"),
    import("./attachments.repository"),
    import("@/server/modules/media/media.repository"),
    import("@/server/modules/media/media.storage"),
    import("@workspace/shared/schema/media"),
    import("@workspace/shared/schema/finance"),
    import("@/server/modules/settings/trash/trash.services"),
    import("@/server/locales/finance/locale.finance"),
    import("@/server/modules/media/media.receiptLink"),
    import("@/server/config/config.db"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const TX = "33333333-3333-4333-8333-333333333333";
const OTHER_TX = "44444444-4444-4444-8444-444444444444";
const RECEIPT = "55555555-5555-4555-8555-555555555555";
const actor = { userId: USER, locale: "en" as const };
const at = new Date("2026-12-01T00:00:00.000Z");
const BASE = process.env.CLOUDINARY_FOLDER!;
const uuid = (n: number) => `66666666-6666-4666-8666-${String(n).padStart(12, "0")}`;

const { patch, restore } = createPatcher();
afterEach(restore);

type Attachment = { id: string; userId: string; transactionId: string; assetId: string; createdAt: Date };
type Asset = Record<string, unknown> & { id: string; userId: string; status: string };

const asset = (n: number, extra: Record<string, unknown> = {}): Asset => ({
    id: uuid(n), userId: USER, kind: "IMAGE", status: "PENDING", storageKey: `${BASE}/receipts/${USER}/${uuid(n)}`, resourceType: "image",
    isPrivate: true, fileName: `bill-${n}.jpg`, createdAt: new Date(), songCover: null, profileAvatar: null, messageAttachment: null, songAudio: null,
    contactAvatar: null, conversationAvatar: null, galleryItem: null, dataBackup: null, ...extra,
});

let owners: Record<string, string>;
let assets: Asset[];
let rows: Attachment[];
let stored: { format: string; bytes: number; width: number; height: number };

const withAsset = (row: Attachment) => ({ ...row, asset: { fileName: String(assets.find(({ id }) => id === row.assetId)!.fileName) } });
const linkOf = (assetId: string) => rows.find((row) => row.assetId === assetId) ?? null;

// The tables in memory. Like the real row lock, a second lock of a transaction waits until the first database transaction ends.
beforeEach(() => {
    owners = { [TX]: USER, [OTHER_TX]: OTHER };
    assets = [asset(1), asset(2)];
    rows = [];
    stored = { format: "jpg", bytes: 2000, width: 900, height: 1600 };
    const locks = new Map<string, Promise<void>>();

    patch(Repo, "transaction", async (run: (db: unknown) => Promise<unknown>) => {
        const db: { release?: () => void } = {};
        try {
            return await run(db);
        } finally {
            db.release?.();
        }
    });
    patch(Repo, "lockTransaction", async (userId: string, id: string, db: { release?: () => void }) => {
        const before = locks.get(id);
        locks.set(id, new Promise((resolve) => { db.release = resolve; }));
        await before;
        return owners[id] === userId;
    });
    patch(Repo, "findOfTransaction", async (userId: string, id: string) =>
        owners[id] === userId ? rows.filter((row) => row.transactionId === id).map(withAsset) : null);
    patch(Repo, "count", async (id: string) => rows.filter((row) => row.transactionId === id).length);
    patch(Repo, "create", async (data: Omit<Attachment, "id" | "createdAt">) => {
        if (linkOf(data.assetId)) throw Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
        const row = { id: `r${rows.length + 1}`, createdAt: at, ...data };
        rows.push(row);
        return withAsset(row);
    });
    patch(MediaRepository, "findOwned", async (userId: string, id: string) => {
        const found = assets.find((item) => item.id === id && item.userId === userId);
        return found ? { ...found, transactionAttachment: linkOf(id) } : null;
    });
    patch(MediaRepository, "markReady", async (id: string) => {
        assets.find((item) => item.id === id)!.status = "READY";
        return { count: 1 };
    });
    patch(MediaRepository, "markDeleted", async () => ({ count: 1 }));
    patch(MediaStorage, "findResource", async () => stored);
    patch(MediaStorage, "destroy", async () => undefined);
});

describe("add and list receipts", () => {
    it("adds an uploaded image to the user's transaction and lists it with private links", async () => {
        const added = await Attachments.add(actor, { transactionId: TX, assetId: uuid(1) });
        expect(added).toMatchObject({ transactionId: TX, fileName: "bill-1.jpg", createdAt: at.toISOString() });
        expect(added.url).toStartWith(`/media/receipts/${uuid(1)}?expires=`);
        expect(added.thumbnailUrl).toBe(`${added.url}&size=thumbnail`);
        const query = new URL(added.url, "https://app.test").searchParams;
        expect(isValidReceiptLink(USER, uuid(1), { expires: query.get("expires")!, signature: query.get("signature")! })).toBe(true);
        expect(assets[0]!.status).toBe("READY");

        await Attachments.add(actor, { transactionId: TX, assetId: uuid(2) });
        const list = await Attachments.list(actor, { transactionId: TX });
        expect(list.max).toBe(5);
        expect(list.items.map((item) => item.fileName)).toEqual(["bill-1.jpg", "bill-2.jpg"]);
        // The storage key never leaves the API.
        expect(JSON.stringify(list)).not.toContain(BASE);
    });

    it("refuses another user's transaction, the same as one that does not exist", async () => {
        const missing = { code: "NOT_FOUND", message: getFinanceMessage("en", "transactionNotFound") };
        for (const transactionId of [OTHER_TX, uuid(99)]) {
            expect(await errorOf(Attachments.list(actor, { transactionId }))).toMatchObject(missing);
            expect(await errorOf(Attachments.add(actor, { transactionId, assetId: uuid(1) }))).toMatchObject(missing);
        }
        expect(rows).toEqual([]);
        expect(assets[0]!.status).toBe("PENDING");
    });

    it("refuses when the transaction is deleted while the image is being checked", async () => {
        patch(MediaStorage, "findResource", async () => { delete owners[TX]; return stored; });
        expect((await errorOf(Attachments.add(actor, { transactionId: TX, assetId: uuid(1) })))?.code).toBe("NOT_FOUND");
        expect(rows).toEqual([]);
    });

    it("refuses another user's image", async () => {
        assets.push(asset(3, { userId: OTHER, storageKey: `${BASE}/receipts/${OTHER}/${uuid(3)}` }));
        expect((await errorOf(Attachments.add(actor, { transactionId: TX, assetId: uuid(3) })))?.code).toBe("NOT_FOUND");
        expect(rows).toEqual([]);
    });
});

describe("at most 5 receipts per transaction", () => {
    it("refuses the sixth, in the user's language, before asking storage", async () => {
        assets = [1, 2, 3, 4, 5, 6].map((n) => asset(n));
        for (const n of [1, 2, 3, 4, 5]) await Attachments.add(actor, { transactionId: TX, assetId: uuid(n) });
        const find = mock(async () => stored);
        patch(MediaStorage, "findResource", find);

        const add = (locale: "en" | "lo") => errorOf(Attachments.add({ userId: USER, locale }, { transactionId: TX, assetId: uuid(6) }));
        expect(await add("en")).toMatchObject({ code: "CONFLICT", message: "A transaction can have up to 5 receipts." });
        expect(await add("lo")).toMatchObject({ code: "CONFLICT", message: "ລາຍການໜຶ່ງແນບໃບບິນໄດ້ສູງສຸດ 5 ຮູບ." });
        expect(find).not.toHaveBeenCalled();
        expect(rows).toHaveLength(TRANSACTION_MAX_ATTACHMENTS);
    });

    it("keeps the limit when many arrive at the same time", async () => {
        const numbers = [1, 2, 3, 4, 5, 6, 7, 8];
        assets = numbers.map((n) => asset(n));
        const errors = await Promise.all(numbers.map((n) => errorOf(Attachments.add(actor, { transactionId: TX, assetId: uuid(n) }))));
        expect(errors.filter((error) => error === null)).toHaveLength(5);
        expect(errors.filter((error) => error?.code === "CONFLICT")).toHaveLength(3);
        expect(rows).toHaveLength(5);
        // A refused image is not confirmed, so the cleanup removes it.
        expect(assets.filter(({ status }) => status === "READY")).toHaveLength(5);
    });
});

describe("only an unused receipt image is accepted", () => {
    it("refuses an image that is already a receipt, of this or another transaction, also when sent twice at once", async () => {
        const sent = await Promise.all([1, 1].map((n) => errorOf(Attachments.add(actor, { transactionId: TX, assetId: uuid(n) }))));
        expect(sent.map((error) => error?.code ?? null).sort()).toEqual(["CONFLICT", null] as never);
        owners[OTHER_TX] = USER;
        expect((await errorOf(Attachments.add(actor, { transactionId: OTHER_TX, assetId: uuid(1) })))?.code).toBe("CONFLICT");
        expect(rows).toHaveLength(1);
    });

    it("refuses an image uploaded for something else", async () => {
        assets.push(asset(3, { storageKey: `${BASE}/song-covers/${USER}/${uuid(3)}` }));
        expect((await errorOf(Attachments.add(actor, { transactionId: TX, assetId: uuid(3) })))?.code).toBe("BAD_REQUEST");
        expect(rows).toEqual([]);
    });

    it("checks the stored file: an accepted type, up to 10 MB", async () => {
        stored = { ...stored, bytes: MEDIA_RECEIPT_MAX_BYTES };
        expect(await errorOf(Attachments.add(actor, { transactionId: TX, assetId: uuid(1) }))).toBeNull();
        for (const wrong of [{ bytes: MEDIA_RECEIPT_MAX_BYTES + 1 }, { format: "gif" }, { format: "pdf" }]) {
            stored = { format: "jpg", bytes: 2000, width: 1, height: 1, ...wrong };
            expect((await errorOf(Attachments.add(actor, { transactionId: TX, assetId: uuid(2) })))?.code).toBe("BAD_REQUEST");
        }
        expect(rows).toHaveLength(1);
    });
});

describe("remove a receipt", () => {
    it("moves it to the trash and answers what Undo needs", async () => {
        const trash = mock<(...args: unknown[]) => Promise<string | null>>(async () => "trash-1");
        patch(TrashServices, "trash", trash);
        expect(await Attachments.remove(actor, { transactionAttachmentId: RECEIPT })).toEqual({ id: RECEIPT, trashItemId: "trash-1" });
        expect(trash.mock.calls[0]).toEqual([USER, "receipt", RECEIPT]);
    });

    it("says not found for a receipt that is not the user's", async () => {
        patch(TrashServices, "trash", async () => null);
        expect(await errorOf(Attachments.remove(actor, { transactionAttachmentId: RECEIPT }))).toMatchObject({
            code: "NOT_FOUND", message: getFinanceMessage("en", "attachmentNotFound"),
        });
    });
});

describe("the queries", () => {
    beforeEach(() => {
        restore();
    });

    it("read and lock only a transaction of the user, of every kind (also debt payments and savings)", async () => {
        const findFirst = mock<(args: { where: unknown }) => Promise<null>>(async () => null);
        const updateMany = mock<(args: { where: unknown }) => Promise<{ count: number }>>(async () => ({ count: 0 }));
        patch(prisma, "transaction", { findFirst, updateMany });
        expect(await Repo.findOfTransaction(USER, TX)).toBeNull();
        expect(await Repo.lockTransaction(USER, TX, prisma)).toBe(false);
        // Nothing about debtPayment or savingsContribution: those transactions take receipts too.
        expect(findFirst.mock.calls[0]![0].where).toEqual({ id: TX, userId: USER });
        expect(updateMany.mock.calls[0]![0].where).toEqual({ id: TX, userId: USER });
    });
});

describe("shared receipt rules", () => {
    const lo = getFinanceTransactionsValidation("lo");
    const message = (schema: { safeParse: (input: unknown) => { success: boolean; error?: { issues: { message: string }[] } } }, input: unknown) =>
        schema.safeParse(input).error?.issues[0]?.message ?? null;

    it("need real ids, with messages in Lao", () => {
        expect(message(lo.zodValidationAddTransactionAttachment, { transactionId: TX, assetId: uuid(1) })).toBeNull();
        expect(message(lo.zodValidationAddTransactionAttachment, { transactionId: "x", assetId: uuid(1) })).toContain("ທຸລະກຳ");
        expect(message(lo.zodValidationAddTransactionAttachment, { transactionId: TX })).not.toBeNull();
        expect(message(lo.zodValidationListTransactionAttachments, {})).not.toBeNull();
        expect(message(lo.zodValidationDeleteTransactionAttachment, { transactionAttachmentId: "x" })).toContain("ໃບບິນ");
    });
});
