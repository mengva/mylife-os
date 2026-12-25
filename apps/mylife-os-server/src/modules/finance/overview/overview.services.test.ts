import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, money } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ FinanceOverviewServices: Overview }, { FinanceOverviewRepository: Repo }, { FinanceTransactionsRepository }, { ReportsRepository }, { prisma }] =
    await Promise.all([
        import("./overview.services"),
        import("./overview.repository"),
        import("../transactions/transactions.repository"),
        import("@/server/modules/reports/reports.repository"),
        import("@/server/config/config.db"),
    ]);

const USER = "11111111-1111-4111-8111-111111111111";
const actor = { userId: USER, locale: "en" as const };
const at = new Date("2026-12-10T12:00:00.000Z");

const { patch, restore } = createPatcher();
afterEach(restore);

describe("finance overview", () => {
    it("returns the month in decimals and each recent transaction in the currency of its account", async () => {
        const none = async () => [];
        for (const model of ["financeAccount", "transfer", "debt", "debtPayment", "savingsGoal", "savingsContribution", "transaction"]) {
            patch(prisma, model, { findMany: none, groupBy: none });
        }
        patch(Repo, "sumByType", async () => [
            { type: "INCOME", _sum: { amount: money("0.30") } },
            { type: "EXPENSE", _sum: { amount: money("0.10") } },
        ]);
        patch(Repo, "sumExpenseByBucket", async () => [{ bucket: "NEEDS", _sum: { amount: money("0.10") } }]);
        patch(Repo, "findBudget", async () => ({ plannedIncomeAmount: money(1000) }));
        patch(FinanceTransactionsRepository, "findRecent", async () => [
            {
                id: "t1", accountId: "a1", account: { name: "Dollars", currencyCode: "USD" }, categoryId: null, category: null, type: "EXPENSE",
                bucket: null, amount: money("10.50"), note: null, totalBillAmount: null, sharedWith: null, isSettled: true,
                transactionAt: at, createdAt: at, debtPayment: null,
            },
        ]);

        const result = await Overview.summary(actor);

        expect(result.month).toMatchObject({ income: 0.3, expense: 0.1, net: 0.2, plannedIncome: 1000, byBucket: [{ bucket: "NEEDS", amount: 0.1 }] });
        expect(result.recentTransactions[0]).toMatchObject({ amount: 10.5, currencyCode: "USD" });
    });

    it("reads the kip budgets only, in the overview and in the reports", async () => {
        const findUnique = mock(async () => null);
        const findMany = mock(async () => []);
        patch(prisma, "monthlyBudget", { findUnique, findMany });

        await Repo.findBudget(USER, 12, 2026);
        await ReportsRepository.findBudgets(USER, [{ month: 12, year: 2026 }]);

        expect(findUnique).toHaveBeenCalledWith(
            expect.objectContaining({ where: { userId_month_year_currencyCode: { userId: USER, month: 12, year: 2026, currencyCode: "LAK" } } })
        );
        expect(findMany).toHaveBeenCalledWith(
            expect.objectContaining({ where: { userId: USER, currencyCode: "LAK", OR: [{ month: 12, year: 2026 }] } })
        );
    });
});
