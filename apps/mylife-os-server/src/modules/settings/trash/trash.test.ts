import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { fakeTimers, money } from "@/server/utils/util.testHelpers";
import { getSettingsMessage } from "@/server/locales/settings/locale.settings";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

await import("@/server/config/config.env");

const [{ TrashServices }, { TrashRepository: Repo }, { TRASH_RETENTION_DAYS }, { MediaServices }] = await Promise.all([
    import("./trash.services"),
    import("./trash.repository"),
    import("@workspace/shared/schema/settings"),
    import("@/server/modules/media/media.services"),
]);

// ---------------------------------------------------------------------------
// In-memory stand-in for the tables the trash touches. It mimics what matters here:
// cascades / SetNull on delete, unique (userId, date) and foreign keys on insert,
// JSON storage of the trash row, and rollback of a failed transaction.
// ---------------------------------------------------------------------------

type Row = Record<string, unknown>;
const USER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

const dbError = (code: string) => Object.assign(new Error(code), { code });

let tables: Record<string, Row[]>;
/** The files each delete forever asked to remove from storage. */
let removedFiles: string[][];
let patches: Array<() => void> = [];
const replace = (target: object, key: string, value: unknown) => {
    const mutable = target as Record<string, unknown>;
    const original = mutable[key];
    mutable[key] = value;
    patches.push(() => {
        mutable[key] = original;
    });
};

const t = (name: string) => tables[name]!;
const same = (a: unknown, b: unknown) => (a instanceof Date && b instanceof Date ? a.getTime() === b.getTime() : a === b);
const byUserDate = (rows: Row[], where: { userId_date: { userId: string; date: Date } }) =>
    rows.find((row) => row.userId === where.userId_date.userId && same(row.date, where.userId_date.date)) ?? null;
const remove = (name: string, keep: (row: Row) => boolean) => {
    tables[name] = t(name).filter(keep);
};

const fakeDb = {
    dailyJournal: {
        findUnique: async ({ where, include }: { where: never; include?: { journalSongs?: unknown } }) => {
            const row = byUserDate(t("journals"), where);
            if (!row) return null;
            if (!include?.journalSongs) return { ...row };
            const songs = t("journalSongs")
                .filter((link) => link.journalId === row.id)
                .map((link) => ({ songId: link.songId, createdAt: link.createdAt }));
            return { ...row, journalSongs: songs };
        },
        delete: async ({ where }: { where: { id: string } }) => {
            remove("journals", (row) => row.id !== where.id);
            remove("journalSongs", (link) => link.journalId !== where.id); // cascade
        },
        create: async ({ data }: { data: Row }) => {
            if (byUserDate(t("journals"), { userId_date: { userId: data.userId as string, date: data.date as Date } })) {
                throw dbError("P2002");
            }
            t("journals").push({ ...data });
        },
    },
    dailyMood: {
        findUnique: async ({ where }: { where: never }) => {
            const row = byUserDate(t("moods"), where);
            return row ? { ...row } : null;
        },
        delete: async ({ where }: { where: { id: string } }) => remove("moods", (row) => row.id !== where.id),
        create: async ({ data }: { data: Row }) => void t("moods").push({ ...data }),
    },
    song: {
        findMany: async ({ where }: { where: { id: { in: string[] }; userId: string } }) =>
            t("songs").filter((song) => where.id.in.includes(song.id as string) && song.userId === where.userId),
    },
    journalSong: {
        createMany: async ({ data }: { data: Row[] }) => void t("journalSongs").push(...data.map((row) => ({ ...row }))),
    },
    transaction: {
        findFirst: async ({ where }: { where: { id: string; userId: string } }) => {
            const row = t("transactions").find((tx) => tx.id === where.id && tx.userId === where.userId);
            if (!row) return null;
            const account = t("accounts").find((a) => a.id === row.accountId)!;
            const category = t("categories").find((c) => c.id === row.categoryId);
            const contribution = t("contributions").find((c) => c.transactionId === row.id);
            const log = t("recurringLogs").find((l) => l.transactionId === row.id);
            return {
                ...row,
                account: { name: account.name, currencyCode: account.currencyCode },
                category: category ? { name: category.name } : null,
                attachments: t("attachments").filter((a) => a.transactionId === row.id).map((a) => ({ ...a })),
                savingsContribution: contribution ? { id: contribution.id } : null,
                recurringLog: log ? { id: log.id } : null,
            };
        },
        delete: async ({ where }: { where: { id: string } }) => {
            remove("transactions", (row) => row.id !== where.id);
            remove("attachments", (row) => row.transactionId !== where.id); // cascade
            for (const row of [...t("contributions"), ...t("recurringLogs")]) {
                if (row.transactionId === where.id) row.transactionId = null; // SetNull
            }
        },
        create: async ({ data }: { data: Row }) => {
            if (!t("accounts").some((a) => a.id === data.accountId)) throw dbError("P2003");
            t("transactions").push({ ...data });
        },
    },
    transactionAttachment: {
        createMany: async ({ data }: { data: Row[] }) => void t("attachments").push(...data.map((row) => ({ ...row }))),
    },
    // Only the filters MediaRepository uses (markDeleted, discard, reclaim, adoptLegacyFile).
    mediaAsset: {
        updateMany: async ({ where, data }: { where: { id: { in: string[] }; userId?: string; status?: { not: string }; galleryItem?: unknown }; data: Row }) => {
            let count = 0;
            for (const row of t("assets")) {
                if (where.userId && row.userId !== where.userId) continue;
                if (where.galleryItem && row.isUsed) continue; // UNLINKED_ASSET
                if (where.id.in.includes(row.id as string) && (!where.status || row.status !== where.status.not)) {
                    Object.assign(row, data);
                    count++;
                }
            }
            return { count };
        },
        findMany: async ({ where }: { where: { id: { in: string[] }; userId: string; status: { not: string } } }) =>
            t("assets")
                .filter((row) => where.id.in.includes(row.id as string) && row.userId === where.userId && row.status !== where.status.not)
                .map((row) => ({ id: row.id })),
        findFirst: async ({ where }: { where: { storageKey: string; userId: string } }) => {
            const row = t("assets").find((asset) => asset.storageKey === where.storageKey && asset.userId === where.userId);
            return row ? { id: row.id } : null;
        },
        create: async ({ data }: { data: Row }) => {
            const id = `adopted-${t("assets").length + 1}`;
            t("assets").push({ ...data, id });
            return { id };
        },
    },
    savingsContribution: {
        updateMany: async ({ where, data }: { where: Row; data: Row }) => {
            for (const row of t("contributions")) {
                if (row.id === where.id && row.transactionId === null) row.transactionId = data.transactionId;
            }
        },
    },
    recurringExpenseLog: {
        updateMany: async ({ where, data }: { where: Row; data: Row }) => {
            for (const row of t("recurringLogs")) {
                if (row.id === where.id && row.transactionId === null) row.transactionId = data.transactionId;
            }
        },
    },
    financeAccount: {
        findMany: async ({ where }: { where: { id: { in: string[] }; userId: string } }) =>
            t("accounts").filter((a) => where.id.in.includes(a.id as string) && a.userId === where.userId),
        findFirst: async ({ where }: { where: { id: string; userId: string } }) =>
            t("accounts").find((a) => a.id === where.id && a.userId === where.userId) ?? null,
        count: async ({ where }: { where: { id: { in: string[] }; userId: string } }) =>
            t("accounts").filter((a) => where.id.in.includes(a.id as string) && a.userId === where.userId).length,
    },
    category: {
        findFirst: async ({ where }: { where: { id: string; userId: string } }) =>
            t("categories").find((c) => c.id === where.id && c.userId === where.userId) ?? null,
    },
    transfer: {
        findFirst: async ({ where }: { where: { id: string; userId: string } }) => {
            const row = t("transfers").find((tr) => tr.id === where.id && tr.userId === where.userId);
            if (!row) return null;
            const account = (id: unknown) => t("accounts").find((a) => a.id === id)!;
            return {
                ...row,
                fromAccount: { name: account(row.fromAccountId).name, currencyCode: account(row.fromAccountId).currencyCode },
                toAccount: { name: account(row.toAccountId).name, currencyCode: account(row.toAccountId).currencyCode },
            };
        },
        delete: async ({ where }: { where: { id: string } }) => remove("transfers", (row) => row.id !== where.id),
        create: async ({ data }: { data: Row }) => void t("transfers").push({ ...data }),
    },
};

// A Decimal-like value, as Prisma returns for exchangeRate
const decimal = (value: string) => ({ toString: () => value });

beforeEach(() => {
    patches = [];
    removedFiles = [];
    replace(MediaServices, "removeDiscarded", async (ids: string[]) => removedFiles.push(ids));
    const day = new Date("2026-12-20T00:00:00.000Z");
    tables = {
        journals: [
            {
                id: "j1", userId: USER, date: day, title: "A good day", content: "Walked by the Mekong.",
                highlights: null, gratitude: "Family", lessons: null,
                createdAt: new Date("2026-12-20T10:00:00.000Z"), updatedAt: new Date("2026-12-20T11:00:00.000Z"),
            },
        ],
        moods: [{ id: "m1", userId: USER, date: day, mood: "HAPPY", moods: ["HAPPY", "TIRED"], note: null, createdAt: day, updatedAt: day }],
        songs: [
            { id: "s1", userId: USER },
            { id: "s2", userId: USER },
        ],
        journalSongs: [
            { journalId: "j1", songId: "s1", createdAt: day },
            { journalId: "j1", songId: "s2", createdAt: day },
        ],
        accounts: [
            { id: "a1", userId: USER, name: "Cash", currencyCode: "LAK" },
            { id: "a2", userId: USER, name: "Bank", currencyCode: "THB" },
        ],
        categories: [{ id: "c1", userId: USER, name: "Food" }],
        transactions: [
            {
                id: "t1", userId: USER, accountId: "a1", categoryId: "c1", type: "EXPENSE", bucket: "NEEDS",
                amount: money("9007199254740993"), note: "Noodles", totalBillAmount: null, sharedWith: null,
                isSettled: true, transactionAt: new Date("2026-12-21T12:00:00.000Z"),
                createdAt: new Date("2026-12-21T12:00:00.000Z"), updatedAt: new Date("2026-12-21T12:00:00.000Z"),
            },
        ],
        attachments: [
            {
                id: "f1", userId: USER, transactionId: "t1", assetId: "m1", createdAt: new Date("2026-12-21T12:00:00.000Z"),
            },
        ],
        assets: [{ id: "m1", userId: USER, status: "READY", storageKey: "k/1", deletedAt: null }],
        contributions: [{ id: "sc1", transactionId: "t1" }],
        recurringLogs: [],
        transfers: [
            {
                id: "tr1", userId: USER, fromAccountId: "a1", toAccountId: "a2", amount: money(1_000_000), note: null,
                toAmount: money(1_650), exchangeRate: decimal("0.00165000"),
                transferredAt: new Date("2026-12-22T12:00:00.000Z"),
                createdAt: new Date("2026-12-22T12:00:00.000Z"), updatedAt: new Date("2026-12-22T12:00:00.000Z"),
            },
        ],
        trash: [],
    };

    // Transactions run on the fake and roll back on error, like Postgres.
    // Rows are only changed by assigning fields, so a copy of each row is enough to roll back.
    replace(Repo, "transaction", async (handler: (db: unknown) => Promise<unknown>) => {
        const before = Object.fromEntries(Object.entries(tables).map(([name, rows]) => [name, rows.map((row) => ({ ...row }))]));
        try {
            return await handler(fakeDb);
        } catch (error) {
            tables = before;
            throw error;
        }
    });
    // The trash row is stored as JSON, as in a jsonb column.
    replace(Repo, "create", async (_db: unknown, data: Row) => {
        const id = `trash-${t("trash").length + 1}`;
        t("trash").push({ ...JSON.parse(JSON.stringify(data)), id, deletedAt: data.deletedAt, expiresAt: data.expiresAt });
        return { id };
    });
    replace(Repo, "findLive", async (_db: unknown, userId: string, id: string, now: Date) => {
        const row = t("trash").find((item) => item.id === id && item.userId === userId && (item.expiresAt as Date) > now);
        return row ? { ...row } : null;
    });
    replace(Repo, "deleteOwned", async (userId: string, id: string) => {
        const before = t("trash").length;
        remove("trash", (item) => !(item.id === id && item.userId === userId));
        return before - t("trash").length;
    });
    replace(Repo, "findOwned", async (_db: unknown, userId: string, id: string) =>
        t("trash").find((item) => item.id === id && item.userId === userId) ?? null);
    replace(Repo, "findOwnedUntil", async (_db: unknown, userId: string, until: Date, take: number) =>
        t("trash").filter((item) => item.userId === userId && (item.deletedAt as Date) <= until).slice(0, take));
    replace(Repo, "deleteManyOwned", async (_db: unknown, userId: string, ids: string[]) => {
        const before = t("trash").length;
        remove("trash", (item) => !(ids.includes(item.id as string) && item.userId === userId));
        return before - t("trash").length;
    });
    replace(Repo, "deleteExpired", async (now: Date, userId?: string) => {
        const before = t("trash").length;
        remove("trash", (item) => !((item.expiresAt as Date) <= now && (!userId || item.userId === userId)));
        return before - t("trash").length;
    });
    replace(Repo, "findPage", async (userId: string, now: Date) => {
        const rows = t("trash").filter((item) => item.userId === userId && (item.expiresAt as Date) > now);
        return [rows, rows.length];
    });
});

afterEach(() => {
    for (const restore of patches.reverse()) restore();
});

const actor = (userId = USER, locale: "en" | "lo" = "en") => ({ userId, locale, ipAddress: null, userAgent: null });

const errorOf = async (promise: Promise<unknown>) => {
    try {
        await promise;
        return null;
    } catch (error) {
        return error as { code?: string; message?: string };
    }
};

/** A copy of the rows. Values (dates, decimals) are kept: nothing changes them in place. */
const clone = <T extends Record<string, Row[]>>(groups: T) =>
    Object.fromEntries(Object.entries(groups).map(([name, rows]) => [name, rows.map((row) => ({ ...row }))])) as T;

/**
 * Rewrites a trash item as the version before decimals stored it: amounts as BigInt, no currencies.
 * `paths` are the amounts inside the snapshot, for example "transaction.amount".
 */
const asVersion1 = (item: Row, paths: string[]) => {
    const stored = item.snapshot as { json: Row; meta: { values: Record<string, unknown> } };
    for (const path of paths) {
        expect(stored.meta.values[path]).toEqual([["custom", "decimal"]]);
        stored.meta.values[path] = ["bigint"];
    }
    for (const key of ["currencyCode", "fromCurrencyCode", "toCurrencyCode"]) delete stored.json[key];
    item.snapshotVersion = 1;
};

// ---------------------------------------------------------------------------

describe("trash: journal day", () => {
    it("moves the entry, its mood and its song links to the trash, then restores them exactly", async () => {
        const before = clone({ journals: t("journals"), moods: t("moods"), links: t("journalSongs") });

        const itemId = await TrashServices.trash(USER, "journalDay", "2026-12-20");

        expect(itemId).toBeTruthy();
        expect(t("journals")).toHaveLength(0);
        expect(t("moods")).toHaveLength(0);
        expect(t("journalSongs")).toHaveLength(0);
        const item = t("trash")[0]!;
        expect(item.entity).toBe("journalDay");
        expect(item.summary).toEqual({ date: "2026-12-20", title: "A good day", excerpt: "Walked by the Mekong.", mood: "HAPPY" });
        const days = ((item.expiresAt as Date).getTime() - (item.deletedAt as Date).getTime()) / 86_400_000;
        expect(days).toBe(TRASH_RETENTION_DAYS);

        expect(await TrashServices.restore(actor(), itemId!)).toEqual({ id: itemId!, entity: "journalDay" });

        expect(t("journals")).toEqual(before.journals);
        expect(t("moods")).toEqual(before.moods);
        expect(t("journalSongs")).toEqual(before.links);
        expect(t("trash")).toHaveLength(0);
    });

    it("restores a day trashed before it could have several moods with its one mood", async () => {
        delete t("moods")[0]!.moods;
        const itemId = await TrashServices.trash(USER, "journalDay", "2026-12-20");

        await TrashServices.restore(actor(), itemId!);
        expect(t("moods")).toMatchObject([{ id: "m1", mood: "HAPPY", moods: ["HAPPY"] }]);
    });

    it("leaves out songs deleted meanwhile", async () => {
        const itemId = await TrashServices.trash(USER, "journalDay", "2026-12-20");
        remove("songs", (song) => song.id !== "s2");

        await TrashServices.restore(actor(), itemId!);
        expect(t("journalSongs").map((link) => link.songId)).toEqual(["s1"]);
    });

    it("stops with a message when the day has a new entry, and keeps the item in the trash", async () => {
        const itemId = await TrashServices.trash(USER, "journalDay", "2026-12-20");
        t("journals").push({ id: "j2", userId: USER, date: new Date("2026-12-20T00:00:00.000Z"), content: "New" });

        const error = await errorOf(TrashServices.restore(actor(), itemId!));
        expect(error?.code).toBe("CONFLICT");
        expect(error?.message).toContain("already has a journal entry");
        // Nothing changed: the new entry stays, the old one is still restorable
        expect(t("journals").map((row) => row.id)).toEqual(["j2"]);
        expect(t("trash")).toHaveLength(1);
    });

    it("gives the conflict message in Lao for a Lao request", async () => {
        const itemId = await TrashServices.trash(USER, "journalDay", "2026-12-20");
        t("journals").push({ id: "j2", userId: USER, date: new Date("2026-12-20T00:00:00.000Z"), content: "New" });
        const error = await errorOf(TrashServices.restore(actor(USER, "lo"), itemId!));
        expect(error?.message).toContain("ມື້ນີ້ມີບັນທຶກປະຈຳວັນແລ້ວ");
    });

    it("restores the entry when the day only has a new mood, and keeps that mood", async () => {
        const before = clone({ journals: t("journals"), links: t("journalSongs") });
        const itemId = await TrashServices.trash(USER, "journalDay", "2026-12-20");
        t("moods").push({ id: "m2", userId: USER, date: new Date("2026-12-20T00:00:00.000Z"), mood: "SAD" });

        await TrashServices.restore(actor(), itemId!);

        expect(t("journals")).toEqual(before.journals);
        expect(t("journalSongs")).toEqual(before.links);
        expect(t("moods").map(({ id, mood }) => ({ id, mood }))).toEqual([{ id: "m2", mood: "SAD" }]);
        expect(t("trash")).toHaveLength(0);
    });

    it("returns null when there is no entry for that day", async () => {
        expect(await TrashServices.trash(USER, "journalDay", "2026-12-01")).toBeNull();
        expect(await TrashServices.trash(OTHER, "journalDay", "2026-12-20")).toBeNull();
        expect(t("trash")).toHaveLength(0);
    });
});

describe("trash: transaction", () => {
    it("restores the transaction (exact amount, dates), its attachments and its savings link", async () => {
        const before = clone({ tx: t("transactions"), files: t("attachments") });

        const itemId = await TrashServices.trash(USER, "transaction", "t1");
        expect(t("transactions")).toHaveLength(0);
        expect(t("attachments")).toHaveLength(0);
        expect(t("contributions")[0]!.transactionId).toBeNull();
        expect(t("trash")[0]!.summary).toEqual({
            type: "EXPENSE", amount: 9_007_199_254_740_992, currencyCode: "LAK", accountName: "Cash",
            categoryName: "Food", note: "Noodles", date: "2026-12-21",
        });

        await TrashServices.restore(actor(), itemId!);

        expect(t("transactions")).toEqual(before.tx);
        expect(t("transactions")[0]!.amount).toEqual(money("9007199254740993")); // exact, not rounded
        expect(t("attachments")).toEqual(before.files);
        expect(t("contributions")[0]!.transactionId).toBe("t1");
    });

    it("restores cents and a shared bill exactly", async () => {
        Object.assign(t("transactions")[0]!, { accountId: "a2", amount: money("10.50"), totalBillAmount: money("20.07") });
        const itemId = await TrashServices.trash(USER, "transaction", "t1");
        expect(t("trash")[0]!.summary).toMatchObject({ amount: 10.5, currencyCode: "THB" });

        await TrashServices.restore(actor(), itemId!);
        expect(t("transactions")[0]).toMatchObject({ amount: money("10.5"), totalBillAmount: money("20.07") });
    });

    it("restores an item trashed before decimals (version 1) with the same amount", async () => {
        const itemId = await TrashServices.trash(USER, "transaction", "t1");
        asVersion1(t("trash")[0]!, ["transaction.amount"]);

        await TrashServices.restore(actor(), itemId!);
        expect(t("transactions")[0]!.amount).toEqual(money("9007199254740993"));
        expect(t("transactions")[0]!.transactionAt).toEqual(new Date("2026-12-21T12:00:00.000Z"));
    });

    it("cannot restore an item of an unknown version", async () => {
        const itemId = await TrashServices.trash(USER, "transaction", "t1");
        t("trash")[0]!.snapshotVersion = 99;
        expect((await errorOf(TrashServices.restore(actor(), itemId!)))?.code).toBe("NOT_FOUND");
        expect(t("trash")).toHaveLength(1);
    });

    it("stops with a message when the account now uses another currency", async () => {
        const itemId = await TrashServices.trash(USER, "transaction", "t1");
        t("accounts")[0]!.currencyCode = "USD";

        const error = await errorOf(TrashServices.restore(actor(USER, "lo"), itemId!));
        expect(error?.code).toBe("CONFLICT");
        expect(error?.message).toContain("ສະກຸນເງິນອື່ນ");
        expect(t("transactions")).toHaveLength(0);
        expect(t("trash")).toHaveLength(1);
    });

    it("releases the attachment files on trash and puts them back to READY on restore", async () => {
        const itemId = await TrashServices.trash(USER, "transaction", "t1");
        expect(t("assets")[0]).toMatchObject({ status: "DELETED" });
        expect(t("assets")[0]!.deletedAt).toBeInstanceOf(Date);

        await TrashServices.restore(actor(), itemId!);
        expect(t("assets")[0]).toMatchObject({ status: "READY", deletedAt: null });
    });

    it("leaves out an attachment whose file was removed from storage meanwhile", async () => {
        const itemId = await TrashServices.trash(USER, "transaction", "t1");
        remove("assets", () => false);

        await TrashServices.restore(actor(), itemId!);
        expect(t("transactions")).toHaveLength(1);
        expect(t("attachments")).toHaveLength(0);
    });

    it("makes the asset of an attachment trashed before media assets existed", async () => {
        const itemId = await TrashServices.trash(USER, "transaction", "t1");
        // An item stored by the old code: attachment rows with their file columns and no assetId, and no asset row.
        const item = t("trash")[0]!;
        const stored = item.snapshot as { json: { attachments: Row[] }; meta?: { values?: Record<string, unknown> } };
        for (const attachment of stored.json.attachments) {
            delete attachment.assetId;
            Object.assign(attachment, { fileName: "receipt.jpg", storageKey: "k/1", mimeType: "image/jpeg", sizeBytes: "2048" });
        }
        // superjson keeps BigInt as a string plus a type note.
        stored.meta = { ...stored.meta, values: { ...stored.meta?.values, "attachments.0.sizeBytes": ["bigint"] } };
        remove("assets", () => false);

        await TrashServices.restore(actor(), itemId!);
        expect(t("assets")).toEqual([
            expect.objectContaining({
                id: "adopted-1", userId: USER, kind: "IMAGE", status: "READY", storageKey: "k/1", resourceType: "image",
                isPrivate: true, fileName: "receipt.jpg", mimeType: "image/jpeg", sizeBytes: 2048n,
            }),
        ]);
        // Only the columns the table still has.
        expect(t("attachments")).toEqual([
            { id: "f1", transactionId: "t1", createdAt: new Date("2026-12-21T12:00:00.000Z"), assetId: "adopted-1", userId: USER },
        ]);
    });

    it("skips an old attachment that has neither an asset nor its file columns", async () => {
        const itemId = await TrashServices.trash(USER, "transaction", "t1");
        const stored = t("trash")[0]!.snapshot as { json: { attachments: Row[] } };
        for (const attachment of stored.json.attachments) delete attachment.assetId;

        await TrashServices.restore(actor(), itemId!);
        expect(t("transactions")).toHaveLength(1);
        expect(t("attachments")).toHaveLength(0);
    });

    it("comes back without a category when the category was deleted meanwhile", async () => {
        const itemId = await TrashServices.trash(USER, "transaction", "t1");
        remove("categories", () => false);

        await TrashServices.restore(actor(), itemId!);
        expect(t("transactions")[0]!.categoryId).toBeNull();
    });

    it("does not take the savings link back when it was given to another transaction", async () => {
        const itemId = await TrashServices.trash(USER, "transaction", "t1");
        t("contributions")[0]!.transactionId = "t9";

        await TrashServices.restore(actor(), itemId!);
        expect(t("contributions")[0]!.transactionId).toBe("t9");
    });

    it("stops with a message when the account no longer exists", async () => {
        const itemId = await TrashServices.trash(USER, "transaction", "t1");
        remove("accounts", (account) => account.id !== "a1");

        const error = await errorOf(TrashServices.restore(actor(), itemId!));
        expect(error?.code).toBe("CONFLICT");
        expect(error?.message).toContain("account of this transaction no longer exists");
        expect(t("transactions")).toHaveLength(0);
        expect(t("trash")).toHaveLength(1);
    });

    it("turns a database constraint error during restore into a clear CONFLICT", async () => {
        const itemId = await TrashServices.trash(USER, "transaction", "t1");
        replace(fakeDb.transaction, "create", async () => {
            throw dbError("P2002");
        });

        const error = await errorOf(TrashServices.restore(actor(), itemId!));
        expect(error?.code).toBe("CONFLICT");
        expect(t("trash")).toHaveLength(1); // rolled back
    });

    it("does the same for a value saved before a database rule refused it, and keeps the item", async () => {
        const itemId = await TrashServices.trash(USER, "transaction", "t1");
        replace(fakeDb.transaction, "create", async () => {
            // What Prisma throws when a CHECK rule refuses a row.
            throw Object.assign(dbError("P2039"), { meta: { driverAdapterError: { cause: { originalCode: "23514" } } } });
        });

        const error = await errorOf(TrashServices.restore(actor(USER, "lo"), itemId!));
        expect(error).toMatchObject({ code: "CONFLICT", message: getSettingsMessage("lo", "trashRestoreConflict") });
        expect(t("trash")).toHaveLength(1);
    });
});

describe("trash: transfer", () => {
    it("keeps the exchange rate exactly and restores the transfer", async () => {
        const itemId = await TrashServices.trash(USER, "transfer", "tr1");
        expect(t("transfers")).toHaveLength(0);
        expect(t("trash")[0]!.summary).toMatchObject({ amount: 1_000_000, toAmount: 1_650, fromAccountName: "Cash", toAccountName: "Bank" });

        await TrashServices.restore(actor(), itemId!);

        const restored = t("transfers")[0]!;
        expect(restored.exchangeRate).toBe("0.00165000");
        expect(restored.amount).toEqual(money(1_000_000));
        expect(restored.transferredAt).toEqual(new Date("2026-12-22T12:00:00.000Z"));
    });

    it("restores a transfer trashed before decimals (version 1) with the same amounts", async () => {
        const itemId = await TrashServices.trash(USER, "transfer", "tr1");
        asVersion1(t("trash")[0]!, ["transfer.amount", "transfer.toAmount"]);

        await TrashServices.restore(actor(), itemId!);
        expect(t("transfers")[0]).toMatchObject({ amount: money(1_000_000), toAmount: money(1_650), exchangeRate: "0.00165000" });
    });

    it("stops with a message when an account now uses another currency", async () => {
        const itemId = await TrashServices.trash(USER, "transfer", "tr1");
        t("accounts")[1]!.currencyCode = "USD";

        const error = await errorOf(TrashServices.restore(actor(), itemId!));
        expect(error?.message).toContain("now uses another currency");
        expect(t("transfers")).toHaveLength(0);
    });

    it("stops with a message when one of the accounts no longer exists", async () => {
        const itemId = await TrashServices.trash(USER, "transfer", "tr1");
        remove("accounts", (account) => account.id !== "a2");

        const error = await errorOf(TrashServices.restore(actor(), itemId!));
        expect(error?.code).toBe("CONFLICT");
        expect(error?.message).toContain("accounts of this transfer no longer exists");
        expect(t("transfers")).toHaveLength(0);
    });
});

describe("trash: access, expiry and clean-up", () => {
    it("never lets another user restore or delete an item", async () => {
        const itemId = await TrashServices.trash(USER, "transaction", "t1");

        expect((await errorOf(TrashServices.restore(actor(OTHER), itemId!)))?.code).toBe("NOT_FOUND");
        expect((await errorOf(TrashServices.deleteForever(actor(OTHER), itemId!)))?.code).toBe("NOT_FOUND");
        expect((await TrashServices.list(actor(OTHER), { page: 1, limit: 20 })).total).toBe(0);
        expect(t("trash")).toHaveLength(1);
    });

    it("restores an item only once", async () => {
        const itemId = await TrashServices.trash(USER, "transfer", "tr1");
        await TrashServices.restore(actor(), itemId!);

        expect((await errorOf(TrashServices.restore(actor(), itemId!)))?.code).toBe("NOT_FOUND");
        expect(t("transfers")).toHaveLength(1);
    });

    it("cannot restore an expired item, and the list removes expired items", async () => {
        const itemId = await TrashServices.trash(USER, "transfer", "tr1");
        t("trash")[0]!.expiresAt = new Date(Date.now() - 1000);

        expect((await errorOf(TrashServices.restore(actor(), itemId!)))?.code).toBe("NOT_FOUND");
        const list = await TrashServices.list(actor(), { page: 1, limit: 20 });
        expect(list.total).toBe(0);
        expect(t("trash")).toHaveLength(0);
    });

    it("lists items with their summary, and deletes forever or empties on request", async () => {
        await TrashServices.trash(USER, "transfer", "tr1");
        const second = await TrashServices.trash(USER, "journalDay", "2026-12-20");

        const list = await TrashServices.list(actor(), { page: 1, limit: 20 });
        expect(list.items.map((item) => item.entity).sort()).toEqual(["journalDay", "transfer"]);

        await TrashServices.deleteForever(actor(), second!);
        expect(t("trash")).toHaveLength(1);
        expect(await TrashServices.empty(actor())).toEqual({ count: 1 });
        expect(t("trash")).toHaveLength(0);
    });

    it("the daily clean-up removes only expired items", async () => {
        await TrashServices.trash(USER, "transfer", "tr1");
        await TrashServices.trash(USER, "transaction", "t1");
        t("trash")[0]!.expiresAt = new Date(Date.now() - 1000);

        expect(await TrashServices.purgeExpired()).toBe(1);
        expect(t("trash").map((item) => item.entity)).toEqual(["transaction"]);
    });
});

describe("the files of an item deleted forever", () => {
    const file = () => t("assets")[0]!;

    it("wait in storage while the item can be restored, and go when it is deleted forever", async () => {
        const id = await TrashServices.trash(USER, "transaction", "t1");
        expect(file().status).toBe("DELETED");
        expect((file().deletedAt as Date).getTime()).toBeGreaterThan(0);
        expect(removedFiles).toEqual([]);

        expect(await TrashServices.deleteForever(actor(), id!)).toEqual({ id: id! });
        expect(file()).toMatchObject({ status: "DELETED", deletedAt: new Date(0) });
        expect(removedFiles).toEqual([["m1"]]);
        expect((await errorOf(TrashServices.restore(actor(), id!)))?.code).toBe("NOT_FOUND");
    });

    it("are still there after a restore", async () => {
        const id = await TrashServices.trash(USER, "transaction", "t1");
        await TrashServices.restore(actor(), id!);
        expect((await errorOf(TrashServices.deleteForever(actor(), id!)))?.code).toBe("NOT_FOUND");
        expect(file()).toMatchObject({ status: "READY", deletedAt: null });
        expect(removedFiles).toEqual([]);
    });

    it("are not touched by someone else", async () => {
        const id = await TrashServices.trash(USER, "transaction", "t1");
        expect((await errorOf(TrashServices.deleteForever(actor(OTHER), id!)))?.code).toBe("NOT_FOUND");
        expect(await TrashServices.empty(actor(OTHER))).toEqual({ count: 0 });
        expect((file().deletedAt as Date).getTime()).toBeGreaterThan(0);
        expect(t("trash")).toHaveLength(1);
    });

    it("stay when something else still uses them, like a chat", async () => {
        const id = await TrashServices.trash(USER, "transaction", "t1");
        Object.assign(file(), { status: "READY", deletedAt: null, isUsed: true });
        await TrashServices.deleteForever(actor(), id!);
        expect(file()).toMatchObject({ status: "READY", deletedAt: null });
    });

    it("of every item go when the trash is emptied, also when it is long", async () => {
        const id = await TrashServices.trash(USER, "transaction", "t1");
        const item = t("trash").find((row) => row.id === id)!;
        for (let n = 0; n < 120; n++) {
            t("assets").push({ id: `x${n}`, userId: USER, status: "DELETED", deletedAt: new Date() });
            const snapshot = JSON.parse(JSON.stringify(item.snapshot).replaceAll('"m1"', `"x${n}"`));
            t("trash").push({ ...item, id: `more-${n}`, snapshot });
        }
        t("trash").push({ ...item, id: "theirs", userId: OTHER });

        expect(await TrashServices.empty(actor())).toEqual({ count: 121 });
        expect(t("trash").map((row) => row.id)).toEqual(["theirs"]);
        expect(t("assets").every((row) => (row.deletedAt as Date).getTime() === 0)).toBe(true);
        expect(removedFiles).toHaveLength(1);
        expect(new Set(removedFiles[0]).size).toBe(121);
    });

    it("that cannot be read do not keep the item in the trash", async () => {
        const id = await TrashServices.trash(USER, "transaction", "t1");
        t("trash")[0]!.snapshotVersion = 99;
        await TrashServices.deleteForever(actor(), id!);
        expect(t("trash")).toHaveLength(0);
        expect(removedFiles).toEqual([[]]);
    });
});

describe("daily clean-up", () => {
    it("starts 60 seconds after the server, then once a day, also after one that failed", async () => {
        const timers = fakeTimers(replace);
        const logged = mock(() => undefined);
        replace(console, "error", logged);
        const purge = mock(async () => 0).mockRejectedValueOnce(new Error("database down"));
        replace(TrashServices, "purgeExpired", purge);

        const stop = TrashServices.startDailyPurge();
        expect(timers.map(({ kind, ms }) => [kind, ms])).toEqual([["once", 60_000], ["repeat", 86_400_000]]);
        expect(purge).not.toHaveBeenCalled();

        timers[0]!.run();
        await Promise.resolve().then(() => undefined);
        expect(purge).toHaveBeenCalledTimes(1);
        expect(logged).toHaveBeenCalledTimes(1);
        timers[1]!.run();
        expect(purge).toHaveBeenCalledTimes(2);

        stop();
        expect(timers).toEqual([]);
    });
});
