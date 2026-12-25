import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf, money } from "@/server/utils/util.testHelpers";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [
    { FinanceBudgetsServices: Budgets },
    { FinanceBudgetsRepository: Repo },
    { FinanceCategoriesRepository: CategoriesRepo },
    { prisma },
] = await Promise.all([
    import("./budgets.services"),
    import("./budgets.repository"),
    import("../categories/categories.repository"),
    import("@/server/config/config.db"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const actor = { userId: USER, locale: "en" as const };

const { patch, restore } = createPatcher();
afterEach(restore);

describe("budgets: month view", () => {
    it("splits the planned income by the 50/30/20 ratios and adds an UNASSIGNED bucket", async () => {
        const findByPeriod = mock(async () => ({
            id: "b1", plannedIncomeAmount: money(10_000_001), needsRatio: 50, wantsRatio: 30, savingsRatio: 20,
            categoryBudgets: [
                { id: "cb1", categoryId: "food", plannedAmount: money(2000), category: { name: "Food", icon: null, color: "needs", bucket: "NEEDS" } },
            ],
        }));
        patch(Repo, "findByPeriod", findByPeriod);
        const sumByType = mock(async () => [{ type: "INCOME", _sum: { amount: money(9000) } }, { type: "EXPENSE", _sum: { amount: money(4000) } }]);
        patch(Repo, "sumByType", sumByType);
        patch(Repo, "sumExpenseByBucket", async () => [
            { bucket: "NEEDS", _sum: { amount: money(3000) } },
            { bucket: null, _sum: { amount: money(1000) } },
        ]);
        patch(Repo, "sumExpenseByCategory", async () => [{ categoryId: "food", _sum: { amount: money(1500) } }]);

        const result = await Budgets.get(actor, { month: 12, year: 2026 });

        expect(findByPeriod).toHaveBeenCalledWith(USER, 12, 2026);
        expect(sumByType).toHaveBeenCalledWith(USER, new Date("2026-12-01T00:00:00.000Z"), new Date("2027-01-01T00:00:00.000Z"));
        expect(result.actual).toEqual({ income: 9000, expense: 4000 });
        expect(result.buckets).toEqual([
            { bucket: "NEEDS", planned: 5_000_001, spent: 3000 }, // 10,000,001 * 50% rounded
            { bucket: "WANTS", planned: 3_000_000, spent: 0 },
            { bucket: "SAVINGS", planned: 2_000_000, spent: 0 },
            { bucket: "UNASSIGNED", planned: 0, spent: 1000 },
        ]);
        expect(result.categories).toEqual([
            expect.objectContaining({ categoryId: "food", plannedAmount: 2000, spent: 1500, categoryColor: "needs" }),
        ]);
    });

    it("shows a month with no budget as zero plans and no UNASSIGNED row", async () => {
        patch(Repo, "findByPeriod", async () => null);
        patch(Repo, "sumByType", async () => []);
        patch(Repo, "sumExpenseByBucket", async () => []);
        patch(Repo, "sumExpenseByCategory", async () => []);

        const result = await Budgets.get(actor, { month: 1, year: 2027 });

        expect(result.budget).toBeNull();
        expect(result.buckets.map((b) => [b.bucket, b.planned])).toEqual([["NEEDS", 0], ["WANTS", 0], ["SAVINGS", 0]]);
        expect(result.categories).toEqual([]);
    });
});

describe("budgets: category lines", () => {
    it("only budgets expense categories", async () => {
        patch(Repo, "findById", async () => ({ id: "b1" }));
        patch(CategoriesRepo, "findById", async () => ({ id: "salary", type: "INCOME", isActive: true }));
        const upsertCategoryBudget = mock(async () => ({ id: "cb1" }));
        patch(Repo, "upsertCategoryBudget", upsertCategoryBudget);

        const input = { monthlyBudgetId: "b1", categoryId: "salary", plannedAmount: 100 };
        expect((await errorOf(Budgets.setCategoryBudget(actor, input)))?.code).toBe("BAD_REQUEST");
        expect(upsertCategoryBudget).not.toHaveBeenCalled();
    });

    it("is NOT_FOUND for a budget of another user", async () => {
        const findById = mock(async () => null);
        patch(Repo, "findById", findById);

        expect((await errorOf(Budgets.setCategoryBudget(actor, { monthlyBudgetId: "b9", categoryId: "food", plannedAmount: 1 })))?.code).toBe("NOT_FOUND");
        expect(findById).toHaveBeenCalledWith(USER, "b9");
    });

    it("saves the planned amount as a decimal", async () => {
        patch(Repo, "findById", async () => ({ id: "b1" }));
        patch(CategoriesRepo, "findById", async () => ({ id: "food", type: "EXPENSE", isActive: true }));
        const upsertCategoryBudget = mock(async () => ({ id: "cb1" }));
        patch(Repo, "upsertCategoryBudget", upsertCategoryBudget);

        expect(await Budgets.setCategoryBudget(actor, { monthlyBudgetId: "b1", categoryId: "food", plannedAmount: 2500 })).toEqual({ id: "cb1" });
        expect(upsertCategoryBudget).toHaveBeenCalledWith("b1", "food", money(2500));
    });
});

describe("budgets: one per month and currency", () => {
    it("reads and saves the kip budget of the month", async () => {
        const key = { userId_month_year_currencyCode: { userId: USER, month: 12, year: 2026, currencyCode: "LAK" } };
        const findUnique = mock(async () => null);
        const upsert = mock(async () => ({ id: "b1" }));
        patch(prisma, "monthlyBudget", { findUnique, upsert });
        const data = { plannedIncomeAmount: money(100), needsRatio: 50, wantsRatio: 30, savingsRatio: 20 };

        await Repo.findByPeriod(USER, 12, 2026);
        await Repo.upsert(USER, 12, 2026, data);

        expect(findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: key }));
        expect(upsert).toHaveBeenCalledWith(
            expect.objectContaining({ where: key, create: { userId: USER, month: 12, year: 2026, currencyCode: "LAK", ...data }, update: data })
        );
    });
});
