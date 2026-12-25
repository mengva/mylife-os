import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, money } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ ReportsServices: Reports }, { PreferencesRepository }, { prisma }, { getReportsValidation }] = await Promise.all([
    import("./reports.services"),
    import("@/server/modules/settings/preferences/preferences.repository"),
    import("@/server/config/config.db"),
    import("@workspace/shared/schema/reports"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const actor = { userId: USER, locale: "en" as const };

const { patch, restore } = createPatcher();
afterEach(restore);

type SumQuery = { by: string[]; where: { userId: string; account?: { currencyCode?: string }; savingsContribution?: unknown } };

/** Nothing saved, except transactions in every currency: the amounts in dollars are small, the others huge. */
const setUp = ({ preference = null, budgets = [], savings = [] }: { preference?: string | null; budgets?: object[]; savings?: object[] } = {}) => {
    const none = async () => [];
    for (const model of ["habit", "goal", "dailyMood", "dailyJournal", "song", "learningRecord", "financeAccount", "category"]) {
        patch(prisma, model, {
            findMany: none,
            groupBy: none,
            count: async () => 0,
            aggregate: async () => ({ _avg: { progress: null }, _sum: { durationMinutes: null }, _count: { _all: 0 } }),
        });
    }
    const groupBy = mock(async ({ by, where }: SumQuery) => {
        const amount = (value: number) => ({ _sum: { amount: money(where.account?.currencyCode === "USD" ? value : value * 1_000_000) } });
        if (where.savingsContribution) return savings;
        if (by[0] === "type") return [{ type: "INCOME", ...amount(200.5) }, { type: "EXPENSE", ...amount(0.3) }];
        if (by[0] === "bucket") return [{ bucket: "NEEDS", ...amount(0.2) }, { bucket: null, ...amount(0.1) }];
        return [{ categoryId: null, ...amount(0.3) }];
    });
    patch(prisma, "transaction", { groupBy });
    const findBudgets = mock<(query: unknown) => Promise<object[]>>(async () => budgets);
    patch(prisma, "monthlyBudget", { findMany: findBudgets });
    patch(PreferencesRepository, "findByUserId", async () => (preference ? { currencyCode: preference } : null));
    return { groupBy, findBudgets };
};

describe("reports: one currency at a time", () => {
    it("reports the caller's money in the chosen currency only", async () => {
        const { groupBy } = setUp();

        const { finance } = await Reports.summary(actor, { period: "month", currencyCode: "USD" });

        expect(finance.currencyCode).toBe("USD");
        expect(finance.current).toEqual({ income: 200.5, expense: 0.3, net: 200.2 });
        expect(finance.trend).toHaveLength(6);
        expect(finance.trend.every((month) => month.income === 200.5 && month.expense === 0.3)).toBe(true);
        expect(finance.categories.map((c) => c.amount)).toEqual([0.3]);
        expect([finance.buckets[0]?.actual, finance.unassignedExpense]).toEqual([0.2, 0.1]);
        // Now, before, 6 months, buckets, categories and savings.
        expect(groupBy).toHaveBeenCalledTimes(11);
        for (const [{ where }] of groupBy.mock.calls) expect(where).toMatchObject({ userId: USER, account: { currencyCode: "USD" } });
    });

    it("starts with the currency in the preferences, or kip without them", async () => {
        setUp({ preference: "USD" });
        expect((await Reports.summary(actor, { period: "month" })).finance).toMatchObject({ currencyCode: "USD", current: { income: 200.5 } });
        setUp();
        expect((await Reports.summary(actor, { period: "month" })).finance.currencyCode).toBe("LAK");
    });

    it("plans with the budgets of the same currency and keeps the cents", async () => {
        const budget = { month: 12, year: 2026, plannedIncomeAmount: money("100.50"), needsRatio: 50, wantsRatio: 30, savingsRatio: 20 };
        const { findBudgets } = setUp({ budgets: [budget] });

        const { finance } = await Reports.summary(actor, { period: "month", currencyCode: "USD" });

        expect(finance.plannedIncome).toBe(100.5);
        expect(finance.buckets.map((b) => b.planned)).toEqual([50.25, 30.15, 20.1]);
        expect(findBudgets.mock.calls[0]?.[0]).toMatchObject({ where: { userId: USER, currencyCode: "USD" } });
    });

    it("plans whole kip", async () => {
        setUp({ budgets: [{ month: 12, year: 2026, plannedIncomeAmount: money(1001), needsRatio: 50, wantsRatio: 30, savingsRatio: 20 }] });
        const { finance } = await Reports.summary(actor, { period: "month", currencyCode: "LAK" });
        expect(finance.buckets.map((b) => b.planned)).toEqual([501, 300, 200]);
    });

    it("counts money moved to a savings goal as saved, and money taken back out not as income", async () => {
        const rate = async (savings: [string, number][]) => {
            const { groupBy } = setUp({ savings: savings.map(([type, amount]) => ({ type, _sum: { amount: money(amount) } })) });
            const { finance } = await Reports.summary(actor, { period: "month", currencyCode: "USD" });
            // The other numbers still show every movement of the accounts.
            expect(finance.current).toEqual({ income: 200.5, expense: 0.3, net: 200.2 });
            const query = groupBy.mock.calls.find(([{ where }]) => where.savingsContribution)?.[0];
            expect(query?.where).toMatchObject({ userId: USER, account: { currencyCode: "USD" }, savingsContribution: { isNot: null } });
            return finance.savingsRate;
        };
        expect(await rate([])).toBe(99.9); // 200.2 of 200.5
        expect(await rate([["EXPENSE", 0.3]])).toBe(100); // everything spent went to a goal
        expect(await rate([["INCOME", 100.5]])).toBe(99.7); // 99.7 of the 100 really earned
        expect(await rate([["INCOME", 200.5]])).toBeNull(); // nothing earned
    });

    it("refuses a wrong currency code in Lao", () => {
        const result = getReportsValidation("lo").zodValidationReportSummary.safeParse({ currencyCode: "$" });
        expect(result.error?.issues[0]?.message).toMatch(/[\u0E80-\u0EFF]/);
    });
});
