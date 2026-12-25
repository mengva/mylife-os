import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, money } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ DashboardServices: Dashboard }, { DashboardRepository: Repo }, { prisma }] = await Promise.all([
    import("./dashboard.services"),
    import("./dashboard.repository"),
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
    patch(prisma, "habit", { count: async () => 0 });
    patch(Repo, "findUserName", async () => ({ firstName: "Noy", englishFirstName: null }));
    patch(Repo, "findActivities", async () => [[], 0]);
    patch(Repo, "findDebtsDue", async () => ({ debts: [], paid: [] }));
    patch(Repo, "findRecurringDue", async () => []);
};
const summary = () => Dashboard.summary(actor as never, { startDate: "2026-12-10", endDate: "2026-12-11", timezoneOffset: -420 } as never);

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
            { id: "r1", title: "Hosting", type: "EXPENSE", interval: "MONTHLY", amount: money("4.99"), currencyCode: "USD", nextDueAt: at },
        ]);

        const { upcoming } = await summary();

        expect(upcoming.map((item) => [item.id, item.amount, item.currencyCode])).toEqual([["d1", 99.9, "THB"], ["r1", 4.99, "USD"]]);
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
