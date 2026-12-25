import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, money } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ DashboardServices: Dashboard }, { DashboardRepository: Repo }, { PreferencesRepository }, { prisma }] = await Promise.all([
    import("./dashboard.services"),
    import("./dashboard.repository"),
    import("@/server/modules/settings/preferences/preferences.repository"),
    import("@/server/config/config.db"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const actor = { userId: USER, locale: "en" as const };
const at = new Date("2026-12-10T12:00:00.000Z");

const { patch, restore } = createPatcher();
afterEach(restore);

/** Every query the dashboard makes finds nothing, unless a test says otherwise. */
const emptyDatabase = () => {
    const none = async () => [];
    for (const model of ["transaction", "transfer", "monthlyBudget", "category", "habitLog", "financeAccount"]) {
        patch(prisma, model, { groupBy: none, findMany: none });
    }
    patch(PreferencesRepository, "findByUserId", async () => null);
    patch(prisma, "habit", { count: async () => 0 });
    patch(Repo, "findUserName", async () => ({ firstName: "Noy", englishFirstName: null }));
    patch(Repo, "findActivities", async () => [[], 0]);
    patch(Repo, "findDebtsDue", async () => ({ debts: [], paid: [] }));
    patch(Repo, "findRecurringDue", async () => []);
};
const summary = (currencyCode?: string) =>
    Dashboard.summary(actor, { startDate: "2026-12-10", endDate: "2026-12-11", timezoneOffset: -420, currencyCode });

/** Income 100.50 and expenses 0.30 in dollars; everything in kip is a million times bigger. */
const twoCurrencies = () => {
    const scale = (where: { account?: { currencyCode?: string } }) => (where.account?.currencyCode === "USD" ? 1 : 1_000_000);
    const groupBy = mock(async ({ by, where }: { by: string[]; where: { userId: string; account?: { currencyCode?: string } } }) => {
        const amount = (value: number) => ({ _sum: { amount: money(value * scale(where)) } });
        if (by[0] === "type") return [{ type: "INCOME", ...amount(100.5) }, { type: "EXPENSE", ...amount(0.3) }];
        if (by[0] === "bucket") return [{ bucket: "NEEDS", ...amount(0.3) }];
        if (by[0] === "categoryId") return [{ categoryId: null, ...amount(0.3) }];
        return [];
    });
    const findMany = mock(async ({ where }: { where: { userId: string; account?: { currencyCode?: string } } }) => [
        { type: "EXPENSE", amount: money(0.3 * scale(where)), transactionAt: at, note: null, category: null, account: { name: "A", currencyCode: "USD" } },
    ]);
    patch(prisma, "transaction", { groupBy, findMany });
    return { groupBy, findMany };
};

describe("dashboard: one currency at a time", () => {
    it("shows totals, buckets, chart and categories of the chosen currency only", async () => {
        emptyDatabase();
        const { groupBy, findMany } = twoCurrencies();

        const result = await summary("USD");

        expect(result.currencyCode).toBe("USD");
        expect(result.totals).toEqual({ income: 100.5, expense: 0.3, net: 100.2 });
        expect(result.previousTotals).toEqual({ income: 100.5, expense: 0.3, net: 100.2 });
        expect(result.buckets[0]).toMatchObject({ bucket: "NEEDS", amount: 0.3, percent: 100 });
        expect(result.cashFlow.points[0]).toEqual({ key: "2026-12-10", income: 0, expense: 0.3 });
        expect(result.categories.map((c) => c.amount)).toEqual([0.3]);
        const sums = groupBy.mock.calls.map(([query]) => query).filter(({ by }) => by[0] !== "accountId");
        expect(sums).toHaveLength(4);
        for (const { where } of sums) expect(where).toMatchObject({ userId: USER, account: { currencyCode: "USD" } });
        // The chart's query is in one currency; the recent transactions are of every currency.
        expect(findMany.mock.calls.map(([{ where }]) => [where.userId, where.account?.currencyCode])).toEqual([[USER, "USD"], [USER, undefined]]);
    });

    it("starts with the currency in the preferences", async () => {
        emptyDatabase();
        twoCurrencies();
        patch(PreferencesRepository, "findByUserId", async () => ({ currencyCode: "USD" }));
        const result = await summary();
        expect([result.currencyCode, result.totals.income]).toEqual(["USD", 100.5]);
    });

    it("compares the split with the budget of the same currency", async () => {
        emptyDatabase();
        const findMany = mock<(query: unknown) => Promise<object[]>>(async () => [{ month: 12, year: 2026, plannedIncomeAmount: money(100), needsRatio: 50, wantsRatio: 30, savingsRatio: 20 }]);
        patch(prisma, "monthlyBudget", { findMany });
        const { buckets } = await summary("THB");
        expect(buckets.map((b) => b.plannedPercent)).toEqual([50, 30, 20]);
        expect(findMany.mock.calls[0]?.[0]).toMatchObject({ where: { userId: USER, currencyCode: "THB", OR: [{ month: 12, year: 2026 }] } });
    });

    it("has a balance per currency, whatever currency is chosen", async () => {
        emptyDatabase();
        patch(Repo, "findActiveAccounts", async () => [
            { id: "usd", currencyCode: "USD", openingBalance: money("20.10") },
            { id: "lak", currencyCode: "LAK", openingBalance: money(500_000) },
            { id: "usd2", currencyCode: "USD", openingBalance: money("0.20") },
        ]);
        patch(prisma, "transaction", {
            findMany: async () => [],
            groupBy: async ({ by }: { by: string[] }) => (by[0] === "accountId" ? [{ accountId: "lak", type: "EXPENSE", _sum: { amount: money(100_000) } }] : []),
        });
        const { balance } = await summary("THB");
        expect(balance).toEqual({ totals: [{ currencyCode: "LAK", balance: 400_000 }, { currencyCode: "USD", balance: 20.3 }], accountCount: 3 });
    });
});

describe("dashboard: currency of each amount", () => {
    it("returns each recent transaction in the currency of its account", async () => {
        emptyDatabase();
        const findRecent = mock(async () => [
            { id: "t1", type: "EXPENSE", amount: money("10.50"), note: null, transactionAt: at, category: null, account: { name: "Dollars", currencyCode: "USD" } },
            { id: "t2", type: "INCOME", amount: money(500_000), note: null, transactionAt: at, category: null, account: { name: "Cash", currencyCode: "LAK" } },
        ]);
        patch(Repo, "findRecentTransactions", findRecent);

        const { recentTransactions } = await summary();

        expect(recentTransactions.map((t) => [t.id, t.amount, t.currencyCode])).toEqual([["t1", 10.5, "USD"], ["t2", 500_000, "LAK"]]);
        expect((findRecent.mock.calls[0] as unknown[])[0]).toBe(USER);
    });

    it("returns each upcoming debt and recurring payment in its own currency, less what is paid", async () => {
        emptyDatabase();
        patch(Repo, "findDebtsDue", async () => ({
            debts: [{ id: "d1", title: null, personName: "Noy", direction: "MONEY_I_OWE", dueDate: at, principalAmount: money("100.10"), currencyCode: "THB" }],
            paid: [{ debtId: "d1", _sum: { amount: money("0.20") } }],
        }));
        patch(Repo, "findRecurringDue", async () => [
            { id: "r1", title: "Hosting", type: "EXPENSE", interval: "MONTHLY", amount: money("4.99"), currencyCode: "USD", nextDueAt: at, endDate: null },
        ]);

        const { upcoming } = await summary();

        expect(upcoming.map((item) => [item.id, item.amount, item.currencyCode])).toEqual([["d1", 99.9, "THB"], ["r1", 4.99, "USD"]]);
    });

    describe("recurring payments coming up", () => {
        const DAY = 86_400_000;
        /** Today in Laos (summary() uses timezoneOffset -420), moved by `days`. */
        const laosDay = (days: number) => new Date(Date.now() + 7 * 3_600_000 + days * DAY).toISOString().slice(0, 10);
        const item = (id: string, due: number, end: number | null = null) => ({
            id, title: id, type: "EXPENSE", interval: "MONTHLY", amount: money(1), currencyCode: "LAK",
            nextDueAt: new Date(`${laosDay(due)}T12:00:00.000Z`), endDate: end === null ? null : new Date(`${laosDay(end)}T00:00:00.000Z`),
        });

        it("shows overdue ones first and leaves out items that have ended", async () => {
            emptyDatabase();
            const ended = Array.from({ length: 6 }, (_, i) => item(`ended${i}`, -5, -6)); // more than the panel shows
            patch(Repo, "findRecurringDue", async () => [
                ...ended, item("late", -3), item("lastLate", -2, -2), item("today", 0), item("lastDay", 4, 4), item("next", 9),
            ]);
            const { upcoming } = await summary();
            expect(upcoming.map((u) => [u.id, u.dueDate, u.kind === "recurring" && u.isOverdue])).toEqual([
                ["late", laosDay(-3), true], ["lastLate", laosDay(-2), true], ["today", laosDay(0), false],
                ["lastDay", laosDay(4), false], ["next", laosDay(9), false],
            ]);
        });

        it("asks for the active items of this user only, up to 30 days ahead", async () => {
            const findMany = mock<(query: unknown) => Promise<unknown[]>>(async () => []);
            patch(prisma, "recurringExpense", { findMany });
            await Repo.findRecurringDue(USER, at);
            expect(findMany.mock.calls[0]?.[0]).toMatchObject({ where: { userId: USER, isActive: true, nextDueAt: { lt: at } }, orderBy: { nextDueAt: "asc" } });
        });
    });

    it("adds up a day of the chart without floating-point noise", async () => {
        emptyDatabase();
        patch(Repo, "findTransactionFlow", async () =>
            ["0.10", "0.20"].map((amount) => ({ type: "EXPENSE", amount: money(amount), transactionAt: at }))
        );
        const { cashFlow } = await summary();
        expect(cashFlow.points[0]).toEqual({ key: "2026-12-10", income: 0, expense: 0.3 });
    });
});
