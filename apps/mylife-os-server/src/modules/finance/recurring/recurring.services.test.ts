import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf, money } from "@/server/utils/util.testHelpers";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [
    { FinanceRecurringServices: Recurring },
    { FinanceRecurringRepository: Repo },
    { FinanceAccountsRepository: AccountsRepo },
    { FinanceCategoriesRepository: CategoriesRepo },
    { TrashServices },
    { prisma },
    { getFinanceRecurringValidation },
    { userToday },
    { firstDueFrom },
] = await Promise.all([
    import("./recurring.services"),
    import("./recurring.repository"),
    import("../accounts/accounts.repository"),
    import("../categories/categories.repository"),
    import("@/server/modules/settings/trash/trash.services"),
    import("@/server/config/config.db"),
    import("@workspace/shared/schema/finance"),
    import("../finance.utils"),
    import("./recurring.utils"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const actor = { userId: USER, locale: "en" as const };
const TX = { tx: true };

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);
const noon = (value: string) => new Date(`${value}T12:00:00.000Z`);
/** A date this many days from today (UTC, like timezoneOffset 0). */
const fromToday = (days: number) => new Date(userToday(0).getTime() + days * 86_400_000).toISOString().slice(0, 10);

const ACCOUNTS: Record<string, object> = {
    kip: { id: "kip", name: "Cash", currencyCode: "LAK", isActive: true },
    baht: { id: "baht", name: "Thai bank", currencyCode: "THB", isActive: true },
    old: { id: "old", name: "Closed", currencyCode: "LAK", isActive: false },
};
const CATEGORIES: Record<string, object> = {
    rent: { id: "rent", name: "Rent", type: "EXPENSE", bucket: "NEEDS", isActive: true },
    salary: { id: "salary", name: "Salary", type: "INCOME", bucket: null, isActive: true },
    archived: { id: "archived", name: "Old", type: "EXPENSE", bucket: "WANTS", isActive: false },
};

const itemRow = (extra: Record<string, unknown> = {}) => ({
    id: "r1", title: "Rent", type: "EXPENSE", amount: money(1000), currencyCode: "LAK", interval: "MONTHLY",
    startDate: day("2026-01-31"), endDate: null, nextDueAt: noon("2026-02-28"), isActive: true,
    categoryId: "rent", accountId: "kip", createdAt: day("2026-01-01"),
    account: ACCOUNTS.kip, category: { id: "rent", name: "Rent", icon: null, color: "needs" }, ...extra,
});

const { patch, restore } = createPatcher();

/** Every write of one test, in order: [name, ...arguments without the transaction]. */
let writes: unknown[][] = [];
let usedTx: unknown[] = [];

/** The item the repository holds. moveDue only works from the due date it is on, like the real query. */
const holdItem = (extra: Record<string, unknown> = {}) => {
    const item = itemRow(extra);
    patch(Repo, "findById", async (userId: string, id: string) => (userId === USER && id === "r1" ? { ...item } : null));
    patch(Repo, "moveDue", async (id: string, from: Date, to: Date, tx: unknown) => {
        usedTx.push(tx);
        if (item.nextDueAt.getTime() !== from.getTime()) return false;
        item.nextDueAt = to;
        writes.push(["moveDue", id, to.toISOString()]);
        return true;
    });
    patch(Repo, "update", async (id: string, data: object, tx: unknown) => {
        usedTx.push(tx);
        writes.push(["update", id, data]);
        return { ...item, ...Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined)) };
    });
    return item;
};
const written = (name: string) => writes.filter(([n]) => n === name).map((entry) => entry.slice(1));

beforeEach(() => {
    writes = [];
    usedTx = [];
    patch(prisma, "$transaction", async (handler: (tx: unknown) => unknown) => handler(TX));
    patch(AccountsRepo, "findById", async (userId: string, id: string) => (userId === USER ? (ACCOUNTS[id] ?? null) : null));
    patch(CategoriesRepo, "findById", async (userId: string, id: string) => (userId === USER ? (CATEGORIES[id] ?? null) : null));
    patch(Repo, "findLastHandled", async () => null);
    patch(Repo, "create", async (data: Record<string, unknown>) => {
        writes.push(["create", data]);
        return itemRow({ ...data, account: null, category: null });
    });
    patch(Repo, "createTransaction", async (data: Record<string, unknown>, tx: unknown) => {
        usedTx.push(tx);
        writes.push(["createTransaction", data]);
        return { id: "t1", amount: data.amount, transactionAt: data.transactionAt };
    });
    patch(Repo, "createLog", async (data: object, tx: unknown) => {
        usedTx.push(tx);
        writes.push(["createLog", data]);
        return { id: "l1" };
    });
});
afterEach(restore);

describe("recurring: due dates", () => {
    /** The first `count` due dates, each one counted from the day after the one before. */
    const series = (start: string, interval: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY", count: number) => {
        const dates: string[] = [];
        let from = day(start);
        while (dates.length < count) {
            const due = firstDueFrom(day(start), interval, from);
            dates.push(due.toISOString().slice(0, 10));
            from = new Date(due.getTime() + 86_400_000);
        }
        return dates;
    };

    it("repeats every day, week, month and year", () => {
        expect(series("2026-12-30", "DAILY", 3)).toEqual(["2026-12-30", "2026-12-31", "2027-01-01"]);
        expect(series("2026-12-26", "WEEKLY", 3)).toEqual(["2026-12-26", "2027-01-02", "2027-01-09"]);
        expect(series("2026-11-15", "MONTHLY", 3)).toEqual(["2026-11-15", "2026-12-15", "2027-01-15"]);
        expect(series("2026-06-01", "YEARLY", 3)).toEqual(["2026-06-01", "2027-06-01", "2028-06-01"]);
    });

    it("uses the last day of a short month, then goes back to the 31st", () => {
        expect(series("2026-01-31", "MONTHLY", 5)).toEqual(["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30", "2026-05-31"]);
    });

    it("puts 29 February on the 28th until the next leap year", () => {
        expect(series("2028-02-29", "YEARLY", 5)).toEqual(["2028-02-29", "2029-02-28", "2030-02-28", "2031-02-28", "2032-02-29"]);
    });

    it("finds the first date on or after a day far from the start", () => {
        const due = (interval: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY", from: string) =>
            firstDueFrom(day("2000-01-31"), interval, day(from)).toISOString().slice(0, 10);
        expect(due("DAILY", "2026-12-26")).toBe("2026-12-26");
        expect(due("WEEKLY", "2026-12-26")).toBe("2026-12-28"); // a Monday, like 2000-01-31
        expect(due("MONTHLY", "2026-02-28")).toBe("2026-02-28");
        expect(due("MONTHLY", "2026-03-01")).toBe("2026-03-31");
        expect(due("YEARLY", "2026-02-01")).toBe("2027-01-31");
        expect(due("DAILY", "1999-01-01")).toBe("2000-01-31"); // never before the start
    });

    it("takes today from the user's timezone", () => {
        const now = new Date("2026-12-25T18:00:00.000Z"); // 01:00 on the 26th in Laos
        expect(userToday(-420, now)).toEqual(day("2026-12-26"));
        expect(userToday(0, now)).toEqual(day("2026-12-25"));
    });
});

describe("recurring: list", () => {
    it("shows the next due date, or none once the item has ended", async () => {
        const findMany = mock(async () => [
            itemRow(),
            itemRow({ id: "r2", endDate: day("2026-02-28") }), // the last date is still to do
            itemRow({ id: "r3", endDate: day("2026-02-27") }),
        ]);
        patch(Repo, "findMany", findMany);
        const items = await Recurring.list(actor, {});

        expect(findMany).toHaveBeenCalledWith(USER, true);
        expect(items.map((item) => item.nextDueDate)).toEqual(["2026-02-28", "2026-02-28", null]);
        expect(items[0]).toEqual({
            id: "r1", title: "Rent", type: "EXPENSE", amount: 1000, currencyCode: "LAK", interval: "MONTHLY",
            startDate: "2026-01-31", endDate: null, nextDueDate: "2026-02-28", isActive: true,
            account: { id: "kip", name: "Cash", currencyCode: "LAK", isActive: true },
            category: { id: "rent", name: "Rent", icon: null, color: "needs" }, createdAt: "2026-01-01T00:00:00.000Z",
        } as never);
    });

    it("can leave out paused items", async () => {
        const findMany = mock(async () => []);
        patch(Repo, "findMany", findMany);
        await Recurring.list(actor, { includeInactive: false });
        expect(findMany).toHaveBeenCalledWith(USER, false);
    });
});

describe("recurring: create", () => {
    const input = (extra: Record<string, unknown> = {}) =>
        ({ title: "Rent", type: "EXPENSE", amount: 1000, interval: "MONTHLY", startDate: fromToday(5), timezoneOffset: 0, ...extra }) as never;

    it("is first due on its start date, in kip when no currency is sent", async () => {
        const dto = await Recurring.create(actor, input({ accountId: "kip", categoryId: "rent" }));
        expect(written("create")[0]?.[0]).toMatchObject({
            userId: USER, amount: money(1000), currencyCode: "LAK", categoryId: "rent", accountId: "kip",
            startDate: day(fromToday(5)), endDate: null, nextDueAt: noon(fromToday(5)),
        });
        expect(dto.nextDueDate).toBe(fromToday(5));
    });

    it("does not make past dates overdue when it started long ago", async () => {
        const dto = await Recurring.create(actor, input({ interval: "WEEKLY", startDate: fromToday(-10) }));
        expect(dto).toMatchObject({ startDate: fromToday(-10), nextDueDate: fromToday(4) });
    });

    it("takes income in another currency, with cents", async () => {
        const dto = await Recurring.create(actor, input({ type: "INCOME", categoryId: "salary", currencyCode: "USD", amount: 500.5 }));
        expect(dto).toMatchObject({ type: "INCOME", currencyCode: "USD", amount: 500.5 });
    });

    it("refuses cents in kip, an archived or unknown account, and a category that does not fit", async () => {
        const cases: [Record<string, unknown>, string, string][] = [
            [{ amount: 10.5 }, "BAD_REQUEST", "decimals"],
            [{ accountId: "old" }, "BAD_REQUEST", "archived"],
            [{ accountId: "not-mine" }, "NOT_FOUND", "Account was not found"],
            [{ categoryId: "salary" }, "BAD_REQUEST", "must match"],
            [{ categoryId: "archived" }, "BAD_REQUEST", "archived"],
            [{ categoryId: "not-mine" }, "NOT_FOUND", "Category was not found"],
        ];
        for (const [extra, code, text] of cases) {
            const error = await errorOf(Recurring.create(actor, input(extra)));
            expect(error?.code).toBe(code);
            expect(error?.message).toContain(text);
        }
        expect(writes).toEqual([]);
    });
});

describe("recurring: record", () => {
    const input = (extra: Record<string, unknown> = {}) =>
        ({ recurringExpenseId: "r1", dueDate: "2026-02-28", transactionAt: "2026-03-02", ...extra }) as never;

    it("creates the transaction and moves on to the next due date, back on the 31st", async () => {
        holdItem();
        const result = await Recurring.record(actor, input());

        expect(written("createTransaction")).toEqual([[{
            userId: USER, accountId: "kip", categoryId: "rent", type: "EXPENSE", bucket: "NEEDS",
            amount: money(1000), note: "Rent", transactionAt: noon("2026-03-02"),
        }]]);
        expect(written("createLog")).toEqual([[{ recurringExpenseId: "r1", dueAt: noon("2026-02-28"), transactionId: "t1" }]]);
        expect(written("moveDue")).toEqual([["r1", noon("2026-03-31").toISOString()]]);
        expect(result).toMatchObject({ transactionId: "t1", item: { id: "r1", nextDueDate: "2026-03-31" } });
        // All in the same database transaction
        expect(usedTx.every((tx) => tx === TX)).toBe(true);
    });

    it("takes another amount, account and note for this time only", async () => {
        ACCOUNTS.kip2 = { id: "kip2", name: "Bank", currencyCode: "LAK", isActive: true };
        holdItem();
        const result = await Recurring.record(actor, input({ amount: 1200, accountId: "kip2", note: "With water" }));
        expect(written("createTransaction")[0]?.[0]).toMatchObject({ amount: money(1200), accountId: "kip2", note: "With water" });
        expect(result.item.amount).toBe(1000);
        expect(written("update")).toEqual([["r1", { lastGeneratedAt: expect.any(Date) }]]);
    });

    it("needs both amounts when the account uses another currency", async () => {
        holdItem();
        const error = await errorOf(Recurring.record(actor, input({ accountId: "baht" })));
        expect(error?.code).toBe("BAD_REQUEST");
        expect(error?.message).toContain("different currencies");
        expect(writes).toEqual([]);

        await Recurring.record(actor, input({ accountId: "baht", accountAmount: 1.75 }));
        expect(written("createTransaction")[0]?.[0]).toMatchObject({ accountId: "baht", amount: money(1.75) });
    });

    it("refuses two different amounts in one currency", async () => {
        holdItem();
        const error = await errorOf(Recurring.record(actor, input({ accountAmount: 900 })));
        expect(error?.message).toContain("must be the same");
        expect(writes).toEqual([]);
    });

    it("records a due date once when the button is pressed twice", async () => {
        holdItem();
        const results = await Promise.all([errorOf(Recurring.record(actor, input())), errorOf(Recurring.record(actor, input()))]);
        expect(results.filter((error) => error === null)).toHaveLength(1);
        expect(results.find((error) => error !== null)?.code).toBe("CONFLICT");
        // and again after the first one is done
        expect((await errorOf(Recurring.record(actor, input())))?.code).toBe("CONFLICT");
        expect(written("createTransaction")).toHaveLength(1);
        expect(written("createLog")).toHaveLength(1);
    });

    it("handles several overdue dates one at a time, oldest first", async () => {
        holdItem();
        expect((await errorOf(Recurring.record(actor, input({ dueDate: "2026-03-31" }))))?.code).toBe("CONFLICT");
        const first = await Recurring.record(actor, input());
        const second = await Recurring.record(actor, input({ dueDate: first.item.nextDueDate }));
        expect([first.item.nextDueDate, second.item.nextDueDate]).toEqual(["2026-03-31", "2026-04-30"]);
    });

    it("ends after the last date", async () => {
        holdItem({ endDate: day("2026-02-28") });
        expect((await Recurring.record(actor, input())).item.nextDueDate).toBeNull();
        const error = await errorOf(Recurring.record(actor, input({ dueDate: "2026-03-31" })));
        expect(error?.code).toBe("BAD_REQUEST");
        expect(error?.message).toContain("has ended");
        expect(written("createTransaction")).toHaveLength(1);
    });

    it("refuses a paused item, a missing or archived account, an archived category, and another user's item", async () => {
        const cases: [Record<string, unknown>, Record<string, unknown>, string, string][] = [
            [{ isActive: false }, {}, "BAD_REQUEST", "paused"],
            [{ accountId: null }, {}, "BAD_REQUEST", "Choose the account"], // its account was deleted
            [{ accountId: "old" }, {}, "BAD_REQUEST", "archived"],
            [{ categoryId: "archived" }, {}, "BAD_REQUEST", "archived"],
            [{}, { accountId: "not-mine" }, "NOT_FOUND", "Account was not found"],
            [{}, { amount: 10.5 }, "BAD_REQUEST", "decimals"],
        ];
        for (const [item, extra, code, text] of cases) {
            holdItem(item);
            const error = await errorOf(Recurring.record(actor, input(extra)));
            expect(error?.code).toBe(code);
            expect(error?.message).toContain(text);
        }
        expect((await errorOf(Recurring.record({ ...actor, userId: "someone-else" }, input())))?.code).toBe("NOT_FOUND");
        expect(writes).toEqual([]);
    });

    it("answers in Lao", async () => {
        holdItem({ isActive: false });
        expect((await errorOf(Recurring.record({ ...actor, locale: "lo" }, input())))?.message).toContain("ຖືກພັກໄວ້");
    });
});

describe("recurring: skip", () => {
    it("moves on without a transaction and keeps the date in the history", async () => {
        holdItem();
        const dto = await Recurring.skip(actor, { recurringExpenseId: "r1", dueDate: "2026-02-28" });
        expect(dto.nextDueDate).toBe("2026-03-31");
        expect(written("createLog")).toEqual([[{ recurringExpenseId: "r1", dueAt: noon("2026-02-28"), transactionId: null }]]);
        expect(written("createTransaction")).toEqual([]);
        // A second click skips nothing more
        expect((await errorOf(Recurring.skip(actor, { recurringExpenseId: "r1", dueDate: "2026-02-28" })))?.code).toBe("CONFLICT");
        expect(written("createLog")).toHaveLength(1);
    });

    it("refuses a paused item and another user's item", async () => {
        holdItem({ isActive: false });
        const input = { recurringExpenseId: "r1", dueDate: "2026-02-28" };
        expect((await errorOf(Recurring.skip(actor, input)))?.code).toBe("BAD_REQUEST");
        expect((await errorOf(Recurring.skip({ ...actor, userId: "someone-else" }, input)))?.code).toBe("NOT_FOUND");
        expect(writes).toEqual([]);
    });
});

describe("recurring: update", () => {
    const update = (extra: Record<string, unknown>) =>
        Recurring.update(actor, { recurringExpenseId: "r1", timezoneOffset: 0, ...extra } as never);

    it("changes the item only: the due date and old transactions stay", async () => {
        holdItem();
        // The form sends every field, also the ones that did not change
        await update({ title: "New rent", amount: 1500, interval: "MONTHLY", startDate: "2026-01-31", isActive: true });
        expect(writes.map(([name]) => name)).toEqual(["update"]);
        expect(written("update")[0]?.[1]).toMatchObject({ title: "New rent", amount: money(1500) });
        expect(written("update")[0]?.[1]).not.toHaveProperty("nextDueAt");
    });

    it("asks for the amount again when the currency changes", async () => {
        holdItem();
        const error = await errorOf(update({ currencyCode: "USD" }));
        expect(error?.code).toBe("BAD_REQUEST");
        expect(error?.message).toContain("Enter the amount again");
        expect((await errorOf(update({ currencyCode: "EUR", amount: 5 })))?.code).toBe("BAD_REQUEST"); // not offered
        expect(writes).toEqual([]);

        await update({ currencyCode: "USD", amount: 50.5 });
        expect(written("update")[0]?.[1]).toMatchObject({ currencyCode: "USD", amount: money(50.5) });
    });

    it("refuses an end date before the saved start date", async () => {
        holdItem();
        const error = await errorOf(update({ endDate: "2026-01-30" }));
        expect(error?.code).toBe("BAD_REQUEST");
        expect(error?.message).toContain("on or after the start date");
        expect(writes).toEqual([]);
    });

    it("checks a new account and category, but keeps ones archived since", async () => {
        holdItem({ accountId: "old", categoryId: "archived" });
        await update({ title: "Same links", accountId: "old", categoryId: "archived" });
        expect(written("update")).toHaveLength(1);

        holdItem();
        for (const extra of [{ accountId: "old" }, { categoryId: "archived" }, { type: "INCOME" }, { categoryId: "salary" }]) {
            expect((await errorOf(update(extra)))?.code).toBe("BAD_REQUEST");
        }
        expect(written("update")).toHaveLength(1);
        await update({ type: "INCOME", categoryId: "salary" });
        await update({ accountId: null, categoryId: null });
        expect(written("update")).toHaveLength(3);
    });

    it("pausing keeps the due date; resuming starts from today, not backwards", async () => {
        const item = holdItem({ interval: "WEEKLY", startDate: day(fromToday(-20)), nextDueAt: noon(fromToday(-13)) });
        await update({ isActive: false });
        expect(written("moveDue")).toEqual([]);

        item.isActive = false;
        await update({ isActive: true });
        expect(written("moveDue")).toEqual([["r1", noon(fromToday(1)).toISOString()]]);
    });

    it("resuming never brings back a date already recorded early", async () => {
        holdItem({ interval: "DAILY", startDate: day(fromToday(-20)), nextDueAt: noon(fromToday(1)), isActive: false });
        patch(Repo, "findLastHandled", async () => noon(fromToday(0)));
        await update({ isActive: true });
        expect(written("moveDue")).toEqual([["r1", noon(fromToday(1)).toISOString()]]);
    });

    it("a new schedule keeps an overdue date overdue, and starts after the last date handled", async () => {
        // Overdue since 3 days: weekly from another weekday
        holdItem({ interval: "DAILY", startDate: day(fromToday(-30)), nextDueAt: noon(fromToday(-3)) });
        await update({ interval: "WEEKLY", startDate: fromToday(-9) });
        expect(written("moveDue")).toEqual([["r1", noon(fromToday(-2)).toISOString()]]);

        writes = [];
        holdItem({ interval: "DAILY", startDate: day(fromToday(-30)), nextDueAt: noon(fromToday(3)) });
        patch(Repo, "findLastHandled", async () => noon(fromToday(2)));
        await update({ interval: "WEEKLY", startDate: fromToday(-5) }); // due today + 2, already handled
        expect(written("moveDue")).toEqual([["r1", noon(fromToday(9)).toISOString()]]);
    });

    it("an ended item with a later end date goes on from today", async () => {
        holdItem({ interval: "DAILY", startDate: day(fromToday(-60)), endDate: day(fromToday(-31)), nextDueAt: noon(fromToday(-30)) });
        const dto = await update({ endDate: fromToday(30) });
        expect(written("moveDue")).toEqual([["r1", noon(fromToday(0)).toISOString()]]);
        expect(dto.nextDueDate).toBe(fromToday(0));
    });

    it("stops when the due date was handled meanwhile, and saves nothing", async () => {
        holdItem();
        patch(Repo, "moveDue", async () => false);
        expect((await errorOf(update({ interval: "DAILY" })))?.code).toBe("CONFLICT");
        expect(writes).toEqual([]);
    });

    it("does not find another user's item", async () => {
        holdItem();
        const error = await errorOf(
            Recurring.update({ ...actor, userId: "someone-else" }, { recurringExpenseId: "r1", title: "Mine", timezoneOffset: 0 } as never)
        );
        expect(error?.code).toBe("NOT_FOUND");
        expect(writes).toEqual([]);
    });
});

describe("recurring: delete", () => {
    it("goes to the trash and returns the id for Undo; another user's item does not", async () => {
        holdItem();
        const trash = mock(async () => "trash-1");
        patch(TrashServices, "trash", trash);
        expect(await Recurring.remove(actor, { recurringExpenseId: "r1" })).toEqual({ id: "r1", trashItemId: "trash-1" });
        expect(trash).toHaveBeenCalledWith(USER, "recurringExpense", "r1");

        const error = await errorOf(Recurring.remove({ ...actor, userId: "someone-else" }, { recurringExpenseId: "r1" }));
        expect(error?.code).toBe("NOT_FOUND");
        expect(trash).toHaveBeenCalledTimes(1);
    });
});

describe("recurring: history", () => {
    it("shows each date with its transaction, in the currency of the account", async () => {
        holdItem();
        const findLogs = mock(async () => [
            [
                { id: "l2", dueAt: noon("2026-02-28"), transaction: null },
                {
                    id: "l1", dueAt: noon("2026-01-31"),
                    transaction: { id: "t1", amount: money(1.75), transactionAt: noon("2026-02-01"), account: { name: "Thai bank", currencyCode: "THB" } },
                },
            ],
            22,
        ]);
        patch(Repo, "findLogs", findLogs);
        expect(await Recurring.history(actor, { recurringExpenseId: "r1", page: 2, limit: 20 })).toEqual({
            items: [
                { id: "l2", dueDate: "2026-02-28", transaction: null },
                { id: "l1", dueDate: "2026-01-31", transaction: { id: "t1", amount: 1.75, currencyCode: "THB", accountName: "Thai bank", transactionAt: "2026-02-01" } },
            ],
            total: 22, page: 2, limit: 20,
        });
        expect(findLogs).toHaveBeenCalledWith("r1", 2, 20);
    });

    it("does not show another user's item", async () => {
        holdItem();
        const error = await errorOf(Recurring.history({ ...actor, userId: "someone-else" }, { recurringExpenseId: "r1", page: 1, limit: 20 }));
        expect(error?.code).toBe("NOT_FOUND");
    });
});

describe("recurring: record an old date again", () => {
    const input = { recurringExpenseLogId: "l1", transactionAt: "2026-02-01" } as never;
    const holdLog = (extra: Record<string, unknown> = {}, item: Record<string, unknown> = {}) => {
        const log = { id: "l1", dueAt: noon("2026-01-31"), transactionId: null as string | null, recurringExpense: itemRow(item), ...extra };
        patch(Repo, "findLog", async (userId: string, id: string) => (userId === USER && id === "l1" ? { ...log } : null));
        patch(Repo, "linkTransaction", async (id: string, transactionId: string) => {
            if (log.transactionId) return false;
            log.transactionId = transactionId;
            writes.push(["linkTransaction", id, transactionId]);
            return true;
        });
    };

    it("creates the transaction on the old date and leaves the next due date alone", async () => {
        holdItem();
        holdLog();
        expect(await Recurring.recordAgain(actor, input)).toEqual({
            id: "l1", dueDate: "2026-01-31",
            transaction: { id: "t1", amount: 1000, currencyCode: "LAK", accountName: "Cash", transactionAt: "2026-02-01" },
        });
        expect(writes.map(([name]) => name)).toEqual(["createTransaction", "linkTransaction"]);
    });

    it("also works for a paused or ended item", async () => {
        holdLog({}, { isActive: false, endDate: day("2026-01-31") });
        expect((await Recurring.recordAgain(actor, input)).transaction?.id).toBe("t1");
    });

    it("refuses a date that has a transaction, also when two requests arrive together", async () => {
        holdLog({ transactionId: "t9" });
        expect((await errorOf(Recurring.recordAgain(actor, input)))?.code).toBe("CONFLICT");
        expect(writes).toEqual([]);

        holdLog();
        const results = await Promise.all([errorOf(Recurring.recordAgain(actor, input)), errorOf(Recurring.recordAgain(actor, input))]);
        // The refused one throws inside the database transaction, so its transaction row is rolled back.
        expect(results.map((error) => error?.code ?? "ok").sort()).toEqual(["CONFLICT", "ok"]);
        expect(written("linkTransaction")).toHaveLength(1);
    });

    it("does not find another user's history", async () => {
        holdLog();
        expect((await errorOf(Recurring.recordAgain({ ...actor, userId: "someone-else" }, input)))?.code).toBe("NOT_FOUND");
        expect(writes).toEqual([]);
    });
});

describe("recurring: shared validation", () => {
    const createEn = getFinanceRecurringValidation("en").zodValidationCreateRecurring;
    const valid = { title: "Rent", type: "EXPENSE", amount: 1000, interval: "MONTHLY", startDate: "2026-01-31" };
    const issue = (schema: { safeParse: (v: unknown) => { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } } }, value: unknown) =>
        schema.safeParse(value).error?.issues[0];

    it("accepts every interval and an empty end date", () => {
        for (const interval of ["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]) {
            expect(createEn.safeParse({ ...valid, interval, endDate: "" }).success).toBe(true);
        }
        expect(createEn.safeParse({ ...valid, endDate: "2026-01-31" }).success).toBe(true); // one time only
    });

    it("refuses wrong values and names the field", () => {
        const cases: [Record<string, unknown>, string][] = [
            [{ title: " " }, "title"],
            [{ title: "x".repeat(121) }, "title"],
            [{ title: "<b>Rent</b>" }, "title"],
            [{ type: "TRANSFER" }, "type"],
            [{ amount: 0 }, "amount"],
            [{ amount: 10.5 }, "amount"], // kip
            [{ currencyCode: "EUR" }, "currencyCode"],
            [{ interval: "HOURLY" }, "interval"],
            [{ startDate: "2026-02-30" }, "startDate"],
            [{ endDate: "2026-01-30" }, "endDate"],
        ];
        for (const [extra, field] of cases) expect(issue(createEn, { ...valid, ...extra })?.path).toEqual([field]);
    });

    it("refuses unknown fields and a wrong order of dates in an update", () => {
        const schema = getFinanceRecurringValidation("en").zodValidationUpdateRecurring;
        expect(schema.safeParse({ recurringExpenseId: ID, isActive: false }).success).toBe(true);
        expect(schema.safeParse({ recurringExpenseId: ID, nextDueAt: "2026-01-01" }).success).toBe(false);
        expect(issue(schema, { recurringExpenseId: ID, startDate: "2026-02-01", endDate: "2026-01-01" })?.path).toEqual(["endDate"]);
    });

    it("refuses a transaction in the future", () => {
        const schema = getFinanceRecurringValidation("en").zodValidationRecordRecurring;
        const record = { recurringExpenseId: ID, dueDate: fromToday(10), transactionAt: fromToday(0) };
        expect(schema.safeParse(record).success).toBe(true); // paid before the due date
        expect(issue(schema, { ...record, transactionAt: fromToday(3) })?.path).toEqual(["transactionAt"]);
    });

    it("answers in Lao", () => {
        const createLo = getFinanceRecurringValidation("lo").zodValidationCreateRecurring;
        expect(issue(createLo, { ...valid, endDate: "2026-01-30" })?.message).toBe("ວັນທີສິ້ນສຸດຕ້ອງບໍ່ກ່ອນວັນທີເລີ່ມ");
        expect(issue(createLo, { ...valid, interval: "HOURLY" })?.message).toBe("ກະລຸນາເລືອກ ຮອບການເກີດຊ້ຳ ໃຫ້ຖືກຕ້ອງ");
    });
});
