import type { PGlite } from "@electric-sql/pglite";
import type { TrashEntity } from "@workspace/shared/schema/settings";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "bun:test";
import { Prisma, type PrismaClient } from "@/server/generated/client";
import { createTestDatabase, createTestPrisma } from "@/server/utils/util.testDatabase";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [
    { prisma },
    { TRASH_ENTITIES },
    { TrashServices },
    { ActivitiesServices },
    { JournalServices },
    { FinanceAccountsServices },
    { FinanceAttachmentsServices },
    { FinanceBudgetsServices },
    { FinanceCategoriesServices },
    { FinanceContactsServices },
    { FinanceDebtsServices },
    { FinanceRecurringServices },
    { FinanceSavingsServices },
    { FinanceTransactionsServices },
    { GalleryServices },
    { MusicPlaylistsServices },
    { MusicSongsServices },
    { MusicUploadServices },
    { GoalsServices },
    { HabitsServices },
    { LearningServices },
] = await Promise.all([
    import("@/server/config/config.db"),
    import("@workspace/shared/schema/settings"),
    import("./trash.services"),
    import("@/server/modules/daily-life/activities/activities.services"),
    import("@/server/modules/daily-life/journal/journal.services"),
    import("@/server/modules/finance/accounts/accounts.services"),
    import("@/server/modules/finance/attachments/attachments.services"),
    import("@/server/modules/finance/budgets/budgets.services"),
    import("@/server/modules/finance/categories/categories.services"),
    import("@/server/modules/finance/contacts/contacts.services"),
    import("@/server/modules/finance/debts/debts.services"),
    import("@/server/modules/finance/recurring/recurring.services"),
    import("@/server/modules/finance/savings/savings.services"),
    import("@/server/modules/finance/transactions/transactions.services"),
    import("@/server/modules/gallery/gallery.services"),
    import("@/server/modules/music/playlists/playlists.services"),
    import("@/server/modules/music/songs/songs.services"),
    import("@/server/modules/music/upload/upload.services"),
    import("@/server/modules/personal-growth/goals/goals.services"),
    import("@/server/modules/personal-growth/habits/habits.services"),
    import("@/server/modules/personal-growth/learning/learning.services"),
]);

const USER_ID = "aaaaaaaa-0000-4000-8000-000000000001";
const actor = { userId: USER_ID, locale: "en" as const, ipAddress: null, userAgent: null };
const JOURNAL_DATE = "2026-03-04";

const at = (time: string) => new Date(`2026-03-${time}Z`);
const day = (date: string) => new Date(`${date}T00:00:00.000Z`);
/** Not the time of the test, so a row that comes back with a new time shows. */
const created = { createdAt: at("01T08:09:10.123") };
const times = { ...created, updatedAt: at("02T11:12:13.456") };

let db: PGlite;
let client: PrismaClient;
const patcher = createPatcher();

/**
 * One user with data of every kind, linked in every way the app allows. Each row the trash deletes has a value in
 * every column, and never the default one: a column that does not come back then shows.
 */
const seed = async () => {
    const userId = USER_ID;
    const own = { userId, ...times };
    await client.user.create({ data: { id: userId, email: "a@test.invalid", phone: "+8562011112222", firstName: "A", lastName: "B" } });

    let files = 0;
    const file = async (kind: "IMAGE" | "AUDIO") => {
        files += 1;
        const { id } = await client.mediaAsset.create({
            data: { ...own, kind, status: "READY", storageKey: `file-${files}`, resourceType: "image", fileName: `${files}.bin`, mimeType: "x/y", sizeBytes: 5n },
        });
        return id;
    };

    // ----- money -----
    const account = (name: string, isDefault: boolean) =>
        client.financeAccount.create({
            data: {
                ...own, name, type: "BANK", currencyCode: "THB", channelCode: "BCEL", channelName: "BCEL One", accountNumber: "0101",
                openingBalance: "1234567890123.45", note: "Note", isDefault, isActive: false,
            },
        });
    const main = await account("Main", false);
    const second = await account("Second", false);
    const unused = await account("Unused", true); // only an account without entries can be deleted

    const category = await client.category.create({
        data: { ...own, name: "Food", type: "EXPENSE", bucket: "NEEDS", icon: "utensils", color: "#123456", isShared: true, isActive: false },
    });
    const month = await client.monthlyBudget.create({ data: { ...own, month: 3, year: 2026 } });
    const categoryBudget = await client.categoryBudget.create({
        data: { ...times, monthlyBudgetId: month.id, categoryId: category.id, plannedAmount: "300.25" },
    });

    /** A transaction with a receipt. */
    const transaction = async (type: "INCOME" | "EXPENSE") => {
        const row = await client.transaction.create({
            data: {
                ...own, accountId: main.id, categoryId: category.id, type, bucket: "WANTS", amount: "100.55", note: "Lunch",
                totalBillAmount: "200.75", sharedWith: "Noy", isSettled: false, transactionAt: at("04T05:06:07.089"),
            },
        });
        const receipt = await client.transactionAttachment.create({
            data: { ...created, userId, transactionId: row.id, assetId: await file("IMAGE") },
        });
        return { ...row, receiptId: receipt.id };
    };
    const lunch = await transaction("EXPENSE");
    const recurring = await client.recurringExpense.create({
        data: {
            ...own, title: "Rent", type: "INCOME", amount: "50.5", currencyCode: "THB", bucket: "WANTS", categoryId: category.id, accountId: unused.id,
            interval: "WEEKLY", startDate: day("2026-01-02"), endDate: day("2026-12-30"), nextDueAt: at("09T00:00:00"),
            lastGeneratedAt: at("03T00:00:01"), sharedWith: "Noy", isActive: false,
        },
    });
    await client.recurringExpenseLog.create({
        data: { ...created, recurringExpenseId: recurring.id, transactionId: lunch.id, dueAt: at("02T00:00:00"), generatedAt: at("02T00:00:05") },
    });
    const transfer = await client.transfer.create({
        data: {
            ...own, fromAccountId: main.id, toAccountId: second.id, amount: "75.25", note: "Move", toAmount: "0.75",
            exchangeRate: "0.00996678", transferredAt: at("05T01:02:03.004"),
        },
    });

    // Paid in full and reached: deleting the last entry opens them again, restoring it closes them.
    const contact = await client.contact.create({
        data: { ...own, name: "Kham", nickname: "K", phone: "+8562033334444", email: "k@test.invalid", note: "Friend", avatarAssetId: await file("IMAGE"), isActive: false },
    });
    const debt = await client.debt.create({
        data: {
            ...own, direction: "MONEY_I_OWE", personName: "Kham", contactId: contact.id, title: "Loan", description: "For the motorbike",
            currencyCode: "THB", principalAmount: "100.55", dueDate: day("2026-06-07"), status: "PAID",
        },
    });
    const payment = await client.debtPayment.create({
        data: {
            ...created, debtId: debt.id, accountId: main.id, transactionId: (await transaction("EXPENSE")).id, amount: "100.55",
            paidAt: at("06T07:08:09.010"), note: "All of it",
        },
    });
    const savingsGoal = await client.savingsGoal.create({
        data: {
            ...own, title: "Trip", description: "To Luang Prabang", currencyCode: "THB", targetAmount: "100.55", targetDate: day("2026-08-09"),
            accountId: unused.id, isCompleted: true,
        },
    });
    const contribution = await client.savingsContribution.create({
        data: {
            ...created, savingsGoalId: savingsGoal.id, accountId: unused.id, transactionId: (await transaction("EXPENSE")).id, amount: "100.55",
            note: "First", contributedAt: at("07T08:09:10.011"),
        },
    });

    // ----- daily life and personal growth -----
    const activityCategory = await client.activityCategory.create({ data: { ...own, name: "Sport" } });
    const activity = await client.activity.create({
        data: {
            ...own, categoryId: activityCategory.id, title: "Run", description: "By the river", location: "Vientiane", startAt: at("08T01:00:00"),
            endAt: at("08T02:00:00"), isAllDay: true, color: "#654321", isCompleted: true,
        },
    });
    const journal = await client.dailyJournal.create({
        data: { ...own, date: day(JOURNAL_DATE), title: "A day", content: "ມື້ນີ້ດີ", highlights: "Sun", gratitude: "Rain", lessons: "Rest" },
    });
    await client.dailyMood.create({ data: { ...own, date: day(JOURNAL_DATE), mood: "WINK", moods: ["WINK", "CLOWN"], note: "Good" } });
    const goal = await client.goal.create({
        data: {
            ...own, title: "Read", description: "Ten books", status: "COMPLETED", startDate: day("2026-01-01"), targetDate: day("2026-05-05"),
            completedAt: at("09T10:11:12.013"), progress: 100,
        },
    });
    await client.goalProgressLog.create({
        data: { ...created, goalId: goal.id, previousProgress: 40, progress: 100, status: "COMPLETED", note: "Done" },
    });
    const habit = await client.habit.create({
        data: {
            ...own, name: "Water", description: "Two liters", icon: "droplet", frequency: "WEEKLY", targetCount: 3, isActive: false,
            startDate: day("2026-01-01"), endDate: day("2026-05-05"),
        },
    });
    await client.habitLog.create({ data: { ...created, habitId: habit.id, date: day(JOURNAL_DATE), completed: false, count: 2, note: "Half" } });
    const learning = await client.learningRecord.create({
        data: {
            ...own, title: "SQL", topic: "Joins", description: "Left and right", resourceUrl: "https://test.invalid/sql",
            learnedAt: at("10T11:12:13.014"), durationMinutes: 45,
        },
    });

    // ----- music and gallery -----
    const folder = await client.songFolder.create({ data: { ...own, name: "Demos" } });
    const song = async (title: string) => {
        const row = await client.song.create({
            data: {
                ...own, title, language: "TH", status: "FINISHED", genre: "Pop", styles: ["slow", "soft"], mood: "WINK", bpm: 90, musicKey: "Am",
                description: "A song", coverAssetId: await file("IMAGE"), isFavorite: true, folderId: folder.id,
            },
        });
        const version = await client.songVersion.create({
            data: { ...created, songId: row.id, versionNumber: 2, lyrics: "ລາ ລາ", note: "Second try" },
        });
        const audio = await client.songAudio.create({
            data: { ...created, userId, songId: row.id, versionId: version.id, assetId: await file("AUDIO"), kind: "MASTER", title: "Final", isPrimary: true },
        });
        return { ...row, audioId: audio.id };
    };
    const firstSong = await song("First");
    const secondSong = await song("Second");
    await client.journalSong.create({ data: { ...created, journalId: journal.id, songId: firstSong.id } });
    await client.listeningHistory.create({
        data: {
            ...own, songId: firstSong.id, status: "COMPLETED", startedAt: at("11T01:00:00"), endedAt: at("11T01:03:00"), lastPosition: 180, duration: 181,
            completionRate: 99.5, source: "PLAYLIST", sourceId: "list", device: "WEB",
        },
    });
    const playlist = await client.playlist.create({ data: { ...own, name: "Evening", description: "Quiet" } });
    await client.playlistItem.createMany({
        data: [secondSong, firstSong].map(({ audioId }, position) => ({ playlistId: playlist.id, audioId, position, addedAt: at("12T01:02:03") })),
    });
    const galleryItem = await client.galleryItem.create({
        data: { ...own, assetId: await file("IMAGE"), caption: "Sunset", takenAt: at("13T10:00:00"), isFavorite: true },
    });

    return {
        account: unused.id, activity: activity.id, audio: firstSong.audioId, category: category.id, categoryBudget: categoryBudget.id,
        contact: contact.id, debt: debt.id, debtPayment: payment.id, galleryItem: galleryItem.id, goal: goal.id, habit: habit.id,
        journalDay: JOURNAL_DATE, learning: learning.id, playlist: playlist.id, receipt: lunch.receiptId, recurringExpense: recurring.id,
        savingsContribution: contribution.id, savingsGoal: savingsGoal.id, song: firstSong.id, transaction: lunch.id, transfer: transfer.id,
    } satisfies Record<TrashEntity, string>;
};

/** Deletes one thing of each kind the way its page does. A new kind does not compile until it is here and in `seed`. */
const REMOVE: Record<TrashEntity, (id: string) => Promise<{ trashItemId: string }>> = {
    account: (accountId) => FinanceAccountsServices.remove(actor, { accountId }),
    activity: (id) => ActivitiesServices.remove(actor, id),
    audio: (id) => MusicUploadServices.remove(actor, id),
    category: (categoryId) => FinanceCategoriesServices.remove(actor, { categoryId }),
    categoryBudget: (categoryBudgetId) => FinanceBudgetsServices.deleteCategoryBudget(actor, { categoryBudgetId }),
    contact: (contactId) => FinanceContactsServices.remove(actor, { contactId }),
    debt: (debtId) => FinanceDebtsServices.remove(actor, { debtId }),
    debtPayment: (debtPaymentId) => FinanceDebtsServices.removePayment(actor, { debtPaymentId }),
    galleryItem: (id) => GalleryServices.remove(actor, id),
    goal: (id) => GoalsServices.remove(actor, id),
    habit: (id) => HabitsServices.remove(actor, id),
    journalDay: (date) => JournalServices.remove(actor, date),
    learning: (id) => LearningServices.remove(actor, id),
    playlist: (id) => MusicPlaylistsServices.remove(actor, id),
    receipt: (transactionAttachmentId) => FinanceAttachmentsServices.remove(actor, { transactionAttachmentId }),
    recurringExpense: (recurringExpenseId) => FinanceRecurringServices.remove(actor, { recurringExpenseId }),
    savingsContribution: (savingsContributionId) => FinanceSavingsServices.removeContribution(actor, { savingsContributionId }),
    savingsGoal: (savingsGoalId) => FinanceSavingsServices.remove(actor, { savingsGoalId }),
    song: (id) => MusicSongsServices.remove(actor, id),
    transaction: (transactionId) => FinanceTransactionsServices.remove(actor, { transactionId }),
    transfer: (transferId) => FinanceAccountsServices.removeTransfer(actor, { transferId }),
};

// ----- what is in the database -----

type Column = { table: string; name: string; default: string | null };
type Link = { from: string; column: string; to: string };
type Row = Record<string, string | null>;
/** Every row of every table, by "table key". */
type State = Map<string, { table: string; row: Row }>;

let columns: Column[];
let links: Link[];

/** The columns of the database itself, not of the Prisma schema, with the text of their default value. */
const readColumns = async (): Promise<Column[]> => {
    const { rows } = await db.query<Column & { type: string }>(`
        SELECT c.relname AS "table", a.attname AS "name", format_type(a.atttypid, a.atttypmod) AS "type", pg_get_expr(d.adbin, d.adrelid) AS "default"
        FROM pg_class c JOIN pg_attribute a ON a.attrelid = c.oid LEFT JOIN pg_attrdef d ON d.adrelid = c.oid AND d.adnum = a.attnum
        WHERE c.relkind = 'r' AND c.relnamespace = 'public'::regnamespace AND a.attnum > 0 AND NOT a.attisdropped`);
    return Promise.all(
        rows.map(async ({ type, ...column }) => {
            if (column.default === null) return column;
            const { rows: values } = await db.query<{ value: string }>(`SELECT (${column.default})::${type}::text AS value`);
            return { ...column, default: values[0]!.value };
        })
    );
};

/** Which column points to which table, where deleting the target also deletes the row or clears the column. */
const readLinks = async (): Promise<Link[]> =>
    (
        await db.query<Link>(`
        SELECT k.conrelid::regclass::text AS "from", a.attname AS "column", k.confrelid::regclass::text AS "to"
        FROM pg_constraint k JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = k.conkey[1]
        WHERE k.contype = 'f' AND k.confdeltype IN ('c', 'n')`)
    ).rows;

const readState = async (): Promise<State> => {
    const state: State = new Map();
    for (const table of new Set(columns.map((column) => column.table))) {
        if (table === "trash_items") continue;
        const names = columns.filter((column) => column.table === table).map(({ name }) => `"${name}"::text`);
        const { rows } = await db.query<Row>(`SELECT ${names.join(", ")} FROM "${table}"`);
        for (const row of rows) state.set(`${table} ${row.id ?? `${row.journal_id} ${row.song_id}`}`, { table, row });
    }
    return state;
};

/** What differs, as "table.column: old -> new". */
const differences = (before: State, after: State): string[] => {
    const found: string[] = [];
    for (const key of new Set([...before.keys(), ...after.keys()])) {
        const [old, now] = [before.get(key), after.get(key)];
        if (!old || !now) found.push(`${key}: ${old ? "is gone" : "is new"}`);
        else for (const name of Object.keys(old.row)) if (old.row[name] !== now.row[name]) found.push(`${old.table}.${name}: ${old.row[name]} -> ${now.row[name]}`);
    }
    return found;
};

/** The rows that are in `before` and not in `after`. */
const deletedRows = (before: State, after: State) => [...before].filter(([key]) => !after.has(key)).map(([, value]) => value);

const trashCount = () => client.trashItem.count();

/** The app cannot fill these: nothing writes the column, or a link it does not make or refuses to delete. */
const NEVER_FILLED = new Set(["gallery_items.deleted_at"]);
const NEVER_LINKED: Partial<Record<TrashEntity, string[]>> = {
    transaction: ["savings_contributions.transaction_id"],
    debt: ["savings_contributions.transaction_id", "recurring_expense_logs.transaction_id"],
    debtPayment: ["savings_contributions.transaction_id", "recurring_expense_logs.transaction_id"],
    savingsContribution: ["recurring_expense_logs.transaction_id"],
    savingsGoal: ["recurring_expense_logs.transaction_id"],
};

beforeAll(async () => {
    db = await createTestDatabase();
    client = createTestPrisma(db);
    columns = await readColumns();
    links = await readLinks();
    // The services and repositories use the shared client: here it is the one of the database in memory.
    for (const model of Object.values(Prisma.ModelName)) {
        const key = `${model[0]!.toLowerCase()}${model.slice(1)}` as Uncapitalize<Prisma.ModelName>;
        patcher.patch(prisma, key, client[key]);
    }
    patcher.patch(prisma, "$transaction", client.$transaction.bind(client));
}, 30_000);

afterAll(async () => {
    patcher.restore();
    await client.$disconnect();
    await db.close();
});

describe("the trash on real tables", () => {
    let ids: Record<TrashEntity, string>;
    let before: State;

    beforeEach(async () => {
        ids = await seed();
        before = await readState();
    });

    afterEach(async () => {
        await db.exec('TRUNCATE "users" CASCADE');
    });

    describe.each([...TRASH_ENTITIES])("%s", (entity) => {
        it("stays as it was when the copy to the trash fails", async () => {
            await db.exec('ALTER TABLE "trash_items" ADD CONSTRAINT "refuse_all" CHECK (false)');
            try {
                const error = await errorOf(REMOVE[entity](ids[entity]));
                expect(String(error)).toContain("refuse_all");
            } finally {
                await db.exec('ALTER TABLE "trash_items" DROP CONSTRAINT "refuse_all"');
            }
            expect(differences(before, await readState())).toEqual([]);
        });

        it("comes back with every row, column and link", async () => {
            const { trashItemId } = await REMOVE[entity](ids[entity]);
            const trashed = await readState();
            expect(deletedRows(before, trashed)).not.toEqual([]);
            expect(await trashCount()).toBe(1);

            await TrashServices.restore(actor, trashItemId);

            const after = await readState();
            // "Last changed" is new for rows that stayed and were linked again, never for rows that came back.
            for (const [key, { row }] of after) {
                if (trashed.has(key) && "updated_at" in row) row.updated_at = before.get(key)?.row.updated_at ?? null;
            }
            expect(differences(before, after)).toEqual([]);
            expect(await trashCount()).toBe(0);
        });

        it("is tested with a value in every column and a row for every link", async () => {
            await REMOVE[entity](ids[entity]);
            const deleted = deletedRows(before, await readState());
            const tables = new Set(deleted.map(({ table }) => table));

            const unfilled = columns.filter(
                (column) =>
                    tables.has(column.table) &&
                    !NEVER_FILLED.has(`${column.table}.${column.name}`) &&
                    deleted.some(({ table, row }) => table === column.table && (row[column.name] === null || row[column.name] === column.default))
            );
            expect(unfilled.map(({ table, name }) => `${table}.${name}`)).toEqual([]);

            const unlinked = links
                .filter(({ to }) => tables.has(to))
                .filter(({ from, column, to }) => {
                    const targets = new Set(deleted.filter(({ table }) => table === to).map(({ row }) => row.id));
                    return ![...before.values()].some(({ table, row }) => table === from && targets.has(row[column] ?? null));
                })
                .map(({ from, column }) => `${from}.${column}`);
            expect(unlinked.sort()).toEqual([...(NEVER_LINKED[entity] ?? [])].sort());
        });
    });
});
