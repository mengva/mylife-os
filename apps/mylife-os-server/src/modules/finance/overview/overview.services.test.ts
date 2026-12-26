import { afterEach, describe, expect, it, mock, setSystemTime } from "bun:test";
import { createPatcher, money } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [
    { FinanceOverviewServices: Overview },
    { FinanceAccountsRepository },
    { FinanceTransactionsRepository },
    { PreferencesRepository },
    { prisma },
    { getFinanceOverviewValidation },
] = await Promise.all([
    import("./overview.services"),
    import("../accounts/accounts.repository"),
    import("../transactions/transactions.repository"),
    import("@/server/modules/settings/preferences/preferences.repository"),
    import("@/server/config/config.db"),
    import("@workspace/shared/schema/finance"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const actor = { userId: USER, locale: "en" as const };
const at = new Date("2026-12-10T12:00:00.000Z");

const { patch, restore } = createPatcher();
afterEach(() => {
    restore();
    setSystemTime();
});

/** Every query finds nothing, unless a test says otherwise. */
const emptyDatabase = (preference: string | null = null) => {
    const none = async () => [];
    for (const model of ["financeAccount", "transfer", "debt", "debtPayment", "savingsGoal", "savingsContribution", "transaction"]) {
        patch(prisma, model, { findMany: none, groupBy: none });
    }
    patch(prisma, "monthlyBudget", { findUnique: async () => null });
    patch(PreferencesRepository, "findByUserId", async () => (preference ? { currencyCode: preference } : null));
};

describe("finance overview", () => {
    it("returns the month in decimals and each recent transaction in the currency of its account", async () => {
        emptyDatabase();
        patch(prisma, "transaction", {
            groupBy: async ({ by }: { by: string[] }) =>
                by[0] === "type"
                    ? [{ type: "INCOME", _sum: { amount: money("0.30") } }, { type: "EXPENSE", _sum: { amount: money("0.10") } }]
                    : by[0] === "bucket" ? [{ bucket: "NEEDS", _sum: { amount: money("0.10") } }] : [],
        });
        patch(prisma, "monthlyBudget", { findUnique: async () => ({ plannedIncomeAmount: money("1000.50") }) });
        patch(FinanceTransactionsRepository, "findRecent", async () => [
            {
                id: "t1", accountId: "a1", account: { name: "Dollars", currencyCode: "USD" }, categoryId: null, category: null, type: "EXPENSE",
                bucket: null, amount: money("10.50"), note: null, totalBillAmount: null, sharedWith: null, isSettled: true,
                transactionAt: at, createdAt: at, debtPayment: null, savingsContribution: null, _count: { attachments: 2 },
            },
        ]);

        const result = await Overview.summary(actor, { currencyCode: "USD" });

        expect(result.currencyCode).toBe("USD");
        expect(result.month).toMatchObject({ income: 0.3, expense: 0.1, net: 0.2, plannedIncome: 1000.5, byBucket: [{ bucket: "NEEDS", amount: 0.1 }] });
        expect(result.recentTransactions[0]).toMatchObject({ amount: 10.5, currencyCode: "USD", attachmentCount: 2 });
    });

    it("counts only the caller's transactions and budget in the chosen currency", async () => {
        emptyDatabase("LAK");
        const groupBy = mock<(query: { by: string[]; where: Record<string, unknown> }) => Promise<object[]>>(async () => []);
        const findUnique = mock<(query: unknown) => Promise<null>>(async () => null);
        patch(prisma, "transaction", { groupBy, findMany: async () => [] });
        patch(prisma, "monthlyBudget", { findUnique });

        await Overview.summary(actor, { currencyCode: "THB" });

        const monthly = groupBy.mock.calls.map(([query]) => query).filter(({ by }) => by[0] === "type" || by[0] === "bucket");
        expect(monthly).toHaveLength(2);
        for (const { where } of monthly) expect(where).toMatchObject({ userId: USER, account: { currencyCode: "THB" } });
        expect(findUnique.mock.calls[0]?.[0]).toMatchObject({ where: { userId_month_year_currencyCode: { userId: USER, currencyCode: "THB" } } });
    });

    it("uses the currency in the preferences when none is chosen", async () => {
        emptyDatabase("USD");
        expect((await Overview.summary(actor, {})).currencyCode).toBe("USD");
    });

    it("shows balances, debts and savings of every currency, never added together", async () => {
        emptyDatabase();
        const account = (id: string, currencyCode: string, openingBalance: number) => ({
            id, name: id, type: "CASH", currencyCode, channelCode: null, channelName: null, accountNumber: null, openingBalance: money(openingBalance),
            note: null, isDefault: false, isActive: true, createdAt: at,
        });
        patch(FinanceAccountsRepository, "findMany", async () => [account("a1", "USD", 20.5), account("a2", "LAK", 500_000)]);
        const debt = (id: string, currencyCode: string, principalAmount: number) => ({
            id, direction: "MONEY_I_OWE", personName: "Noy", title: null, description: null, currencyCode, principalAmount: money(principalAmount),
            dueDate: null, status: "ACTIVE", createdAt: at, _count: { payments: 0 }, contact: null,
        });
        const goal = (id: string, currencyCode: string, targetAmount: number) => ({
            id, title: "Trip", description: null, currencyCode, targetAmount: money(targetAmount), targetDate: null, isCompleted: false,
            createdAt: at, _count: { contributions: 1 },
        });
        patch(prisma, "debt", { findMany: async () => [debt("d1", "USD", 100), debt("d2", "LAK", 500_000)] });
        patch(prisma, "savingsGoal", { findMany: async () => [goal("g1", "THB", 900), goal("g2", "LAK", 1_000_000)] });
        patch(prisma, "savingsContribution", {
            groupBy: async () => [{ savingsGoalId: "g1", _sum: { amount: money(90) } }, { savingsGoalId: "g2", _sum: { amount: money(250_000) } }],
        });

        const result = await Overview.summary(actor, { currencyCode: "USD" });

        expect(result.balances).toEqual([{ currencyCode: "LAK", balance: 500_000 }, { currencyCode: "USD", balance: 20.5 }]);
        expect(result.activeAccounts).toBe(2);
        expect(result.debts).toEqual([{ currencyCode: "LAK", iOwe: 500_000, owedToMe: 0 }, { currencyCode: "USD", iOwe: 100, owedToMe: 0 }]);
        expect(result.savings).toEqual([{ currencyCode: "LAK", saved: 250_000, target: 1_000_000 }, { currencyCode: "THB", saved: 90, target: 900 }]);
    });
});

describe("finance overview: the user's month", () => {
    /** The month the overview answers with, and the first and last moment its totals ask for. */
    const monthAt = async (now: string, timezoneOffset?: number) => {
        emptyDatabase();
        const groupBy = mock<(query: { by: string[]; where: { transactionAt?: object } }) => Promise<object[]>>(async () => []);
        const findUnique = mock<(query: unknown) => Promise<null>>(async () => null);
        patch(prisma, "transaction", { groupBy, findMany: async () => [] });
        patch(prisma, "monthlyBudget", { findUnique });
        setSystemTime(new Date(now));

        const { month } = await Overview.summary(actor, { timezoneOffset });

        const totals = groupBy.mock.calls.map(([query]) => query).find(({ by }) => by[0] === "type");
        expect(findUnique.mock.calls[0]?.[0]).toMatchObject({ where: { userId_month_year_currencyCode: { month: month.month, year: month.year } } });
        return { month: [month.year, month.month], range: totals?.where.transactionAt };
    };

    it("is already the new month at 02:00 on the 1st in Laos", async () => {
        expect(await monthAt("2026-12-31T19:00:00.000Z", -420)).toEqual({
            month: [2027, 1],
            range: { gte: new Date("2027-01-01T00:00:00.000Z"), lt: new Date("2027-02-01T00:00:00.000Z") },
        });
    });

    it("is still the old month in the evening of the last day in New York", async () => {
        expect((await monthAt("2027-01-01T02:00:00.000Z", 300)).month).toEqual([2026, 12]);
    });

    it("is the UTC month when no time zone is sent, as before", async () => {
        expect((await monthAt("2026-12-31T19:00:00.000Z")).month).toEqual([2026, 12]);
    });
});

describe("finance overview: input", () => {
    const parse = (locale: "en" | "lo", input: unknown) => getFinanceOverviewValidation(locale).zodValidationFinanceOverview.safeParse(input);

    it("takes no currency, or a code in any case", () => {
        expect(parse("en", {}).data).toEqual({});
        expect(parse("en", { currencyCode: " usd " }).data).toEqual({ currencyCode: "USD" });
    });

    it("refuses anything that is not a currency code, in English and Lao", () => {
        const message = (locale: "en" | "lo") => parse(locale, { currencyCode: "dollars" }).error?.issues[0]?.message ?? "";
        expect(message("en")).toMatch(/currency/i);
        expect(message("lo")).toMatch(/[\u0E80-\u0EFF]/);
    });

    it("takes a time zone offset in minutes and refuses an impossible one, in English and Lao", () => {
        expect(parse("en", { timezoneOffset: -420 }).data).toEqual({ timezoneOffset: -420 });
        const message = (locale: "en" | "lo") => parse(locale, { timezoneOffset: 5000 }).error?.issues[0]?.message ?? "";
        expect(message("en")).toMatch(/timezone/i);
        expect(message("lo")).toMatch(/[\u0E80-\u0EFF]/);
    });
});
