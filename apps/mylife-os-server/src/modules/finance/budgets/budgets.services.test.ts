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

const { getFinanceBudgetsValidation } = await import("@workspace/shared/schema/finance");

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

        expect(findByPeriod).toHaveBeenCalledWith(USER, { month: 12, year: 2026, currencyCode: "LAK" });
        expect(sumByType).toHaveBeenCalledWith(USER, "LAK", new Date("2026-12-01T00:00:00.000Z"), new Date("2027-01-01T00:00:00.000Z"));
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
        patch(Repo, "findById", async () => ({ id: "b1", currencyCode: "LAK" }));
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
        patch(Repo, "findById", async () => ({ id: "b1", currencyCode: "LAK" }));
        patch(CategoriesRepo, "findById", async () => ({ id: "food", type: "EXPENSE", isActive: true }));
        const upsertCategoryBudget = mock(async () => ({ id: "cb1" }));
        patch(Repo, "upsertCategoryBudget", upsertCategoryBudget);

        expect(await Budgets.setCategoryBudget(actor, { monthlyBudgetId: "b1", categoryId: "food", plannedAmount: 2500 })).toEqual({ id: "cb1" });
        expect(upsertCategoryBudget).toHaveBeenCalledWith("b1", "food", money(2500));
    });
});

describe("budgets: one per month and currency", () => {
    const ratios = { needsRatio: 50, wantsRatio: 30, savingsRatio: 20 };
    const DECEMBER = { month: 12, year: 2026 };

    /** Budgets of a month per currency, and expenses in accounts of each currency, as the database holds them. */
    const database = () => {
        type Key = { userId: string; month: number; year: number; currencyCode: string };
        const budgets = new Map<string, Record<string, unknown>>();
        const expenses = [
            { currencyCode: "LAK", categoryId: "food", bucket: "NEEDS", amount: 500_000 },
            { currencyCode: "THB", categoryId: "food", bucket: "NEEDS", amount: 120.5 },
            { currencyCode: "THB", categoryId: "fun", bucket: "WANTS", amount: 80 },
        ];
        const keyOf = ({ userId_month_year_currencyCode: k }: { userId_month_year_currencyCode: Key }) =>
            [k.userId, k.month, k.year, k.currencyCode].join("|");
        patch(prisma, "monthlyBudget", {
            findUnique: async ({ where }: { where: { userId_month_year_currencyCode: Key } }) => budgets.get(keyOf(where)) ?? null,
            upsert: async ({ where, create, update }: { where: { userId_month_year_currencyCode: Key }; create: object; update: object }) => {
                const key = keyOf(where);
                const row = { ...(budgets.get(key) ?? { id: key, categoryBudgets: [], ...create }), ...update };
                budgets.set(key, row);
                return { id: key };
            },
        });
        patch(prisma, "transaction", {
            groupBy: async ({ by, where }: { by: ["type" | "bucket" | "categoryId"]; where: { userId: string; account: { currencyCode: string } } }) => {
                expect(where.userId).toBe(USER);
                const rows = expenses.filter((e) => e.currencyCode === where.account.currencyCode).map((e) => ({ ...e, type: "EXPENSE" }));
                return [...new Set(rows.map((r) => r[by[0]]))].map((value) => ({
                    [by[0]]: value,
                    _sum: { amount: money(rows.filter((r) => r[by[0]] === value).reduce((sum, r) => sum + r.amount, 0)) },
                }));
            },
        });
        return budgets;
    };

    it("keeps the kip and the baht budget of one month apart: plans and spending never mix", async () => {
        const budgets = database();
        await Budgets.upsert(actor, { ...DECEMBER, currencyCode: "LAK", plannedIncomeAmount: 5_000_000, ...ratios });
        await Budgets.upsert(actor, { ...DECEMBER, currencyCode: "THB", plannedIncomeAmount: 1000.5, ...ratios });
        expect(budgets.size).toBe(2);

        const lak = await Budgets.get(actor, { ...DECEMBER, currencyCode: "LAK" });
        const thb = await Budgets.get(actor, { ...DECEMBER, currencyCode: "THB" });
        const usd = await Budgets.get(actor, { ...DECEMBER, currencyCode: "USD" });

        expect(lak).toMatchObject({ currencyCode: "LAK", budget: { plannedIncomeAmount: 5_000_000 }, actual: { income: 0, expense: 500_000 } });
        expect(lak.buckets.map((b) => [b.bucket, b.planned, b.spent])).toEqual([
            ["NEEDS", 2_500_000, 500_000], ["WANTS", 1_500_000, 0], ["SAVINGS", 1_000_000, 0],
        ]);
        expect(thb).toMatchObject({ currencyCode: "THB", budget: { plannedIncomeAmount: 1000.5 }, actual: { income: 0, expense: 200.5 } });
        // 1000.50 x 50 / 30 / 20 %, rounded to satang
        expect(thb.buckets.map((b) => [b.bucket, b.planned, b.spent])).toEqual([
            ["NEEDS", 500.25, 120.5], ["WANTS", 300.15, 80], ["SAVINGS", 200.1, 0],
        ]);
        expect(usd).toMatchObject({ budget: null, actual: { income: 0, expense: 0 } });
    });

    it("saving one currency again changes only that budget", async () => {
        const budgets = database();
        await Budgets.upsert(actor, { ...DECEMBER, currencyCode: "LAK", plannedIncomeAmount: 100, ...ratios });
        await Budgets.upsert(actor, { ...DECEMBER, currencyCode: "THB", plannedIncomeAmount: 200, ...ratios });
        await Budgets.upsert(actor, { ...DECEMBER, currencyCode: "THB", plannedIncomeAmount: 300, ...ratios });
        expect([...budgets.values()].map((b) => [b.currencyCode, Number(b.plannedIncomeAmount)])).toEqual([["LAK", 100], ["THB", 300]]);
    });

    it("means kip when no currency is sent, as before", async () => {
        const budgets = database();
        await Budgets.upsert(actor, { ...DECEMBER, plannedIncomeAmount: 100, ...ratios });
        expect([...budgets.keys()]).toEqual([`${USER}|12|2026|LAK`]);
        expect((await Budgets.get(actor, DECEMBER)).currencyCode).toBe("LAK");
    });

    it("allows cents in the currency of the budget only, for the month and for a category", async () => {
        const budgets = database();
        expect((await errorOf(Budgets.upsert(actor, { ...DECEMBER, plannedIncomeAmount: 10.5, ...ratios })))?.message)
            .toBe("Amounts in LAK cannot have decimals");
        expect(budgets.size).toBe(0);

        patch(CategoriesRepo, "findById", async () => ({ id: "food", type: "EXPENSE", isActive: true }));
        const upsertCategoryBudget = mock(async () => ({ id: "cb1" }));
        patch(Repo, "upsertCategoryBudget", upsertCategoryBudget);
        const set = (currencyCode: string) => {
            patch(Repo, "findById", async () => ({ id: "b1", currencyCode }));
            return errorOf(Budgets.setCategoryBudget(actor, { monthlyBudgetId: "b1", categoryId: "food", plannedAmount: 10.5 }));
        };
        expect((await set("LAK"))?.message).toBe("Amounts in LAK cannot have decimals");
        expect(upsertCategoryBudget).not.toHaveBeenCalled();
        expect(await set("USD")).toBeNull();
        expect(upsertCategoryBudget).toHaveBeenCalledWith("b1", "food", money("10.5"));
    });

    it("shared schema: one of the offered currencies, with the cents it has", () => {
        const issue = (input: Record<string, unknown>, locale: "en" | "lo" = "en") => {
            const result = getFinanceBudgetsValidation(locale).zodValidationUpsertBudget.safeParse({ ...DECEMBER, plannedIncomeAmount: 100, ...ratios, ...input });
            return result.success ? null : [result.error.issues[0]?.path[0], result.error.issues[0]?.message];
        };
        expect(issue({})).toBeNull();
        expect(issue({ currencyCode: "THB", plannedIncomeAmount: 10.55 })).toBeNull();
        expect(issue({ currencyCode: "EUR" })).toEqual(["currencyCode", "Choose one of these currencies: LAK, THB, USD"]);
        expect(issue({ plannedIncomeAmount: 10.5 })).toEqual(["plannedIncomeAmount", "Amounts in LAK cannot have decimals"]);
        expect(issue({ currencyCode: "USD", plannedIncomeAmount: 10.555 }, "lo"))
            .toEqual(["plannedIncomeAmount", "ລາຍຮັບທີ່ວາງແຜນ ໃສ່ເລກທົດສະນິຍົມໄດ້ບໍ່ເກີນ 2 ຕຳແໜ່ງ"]);
        expect(issue({ plannedIncomeAmount: -1 })?.[0]).toBe("plannedIncomeAmount");
    });
});
