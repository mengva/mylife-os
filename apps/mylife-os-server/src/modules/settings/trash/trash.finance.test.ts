import { describe, expect, it } from "bun:test";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

await import("@/server/config/config.env");

const {
    accountHandler,
    categoryBudgetHandler,
    categoryHandler,
    debtHandler,
    debtPaymentHandler,
    savingsContributionHandler,
    savingsGoalHandler,
} = await import("./trash.handlers.finance");
const { errorOf, fakeDb } = await import("./trash.test.utils");

const USER = "11111111-1111-4111-8111-111111111111";
const actor = (locale: "en" | "lo" = "en") => ({ userId: USER, locale, ipAddress: null, userAgent: null });
const at = new Date("2026-12-01T00:00:00.000Z");

const account = (id: string, extra: Record<string, unknown> = {}) => ({
    id, userId: USER, name: "Cash", type: "CASH", currencyCode: "LAK", openingBalance: 500n, note: null,
    isDefault: false, isActive: true, createdAt: at, updatedAt: at, ...extra,
});
const category = { id: "c1", userId: USER, name: "Food", type: "EXPENSE", bucket: null, icon: null, color: null, isShared: false, isActive: true, createdAt: at, updatedAt: at };
const debtRow = {
    id: "d1", userId: USER, direction: "MONEY_I_OWE", personName: "Noy", contactId: "k1", title: null, description: null,
    principalAmount: 1000n, dueDate: null, status: "ACTIVE", createdAt: at, updatedAt: at,
};
const payment = { id: "p1", debtId: "d1", accountId: "a1", transactionId: "t1", amount: 400n, paidAt: at, note: null, createdAt: at };
const paymentTx = {
    transaction: {
        id: "t1", userId: USER, accountId: "a1", categoryId: null, type: "EXPENSE", bucket: "NEEDS", amount: 400n, note: null,
        totalBillAmount: null, sharedWith: null, isSettled: true, transactionAt: at, createdAt: at, updatedAt: at,
    },
    attachments: [],
    savingsContributionId: null,
    recurringLogId: null,
};

describe("trash: account", () => {
    it("captures the rows linked to the account, then deletes it", async () => {
        const fake = fakeDb({
            "financeAccount.findFirst": () => account("a1"),
            "recurringExpense.findMany": () => [{ id: "r1" }],
            "savingsGoal.findMany": () => [{ id: "g1" }],
            "savingsContribution.findMany": () => [{ id: "s1" }, { id: "s2" }],
        });
        const captured = await accountHandler.capture(fake.db, USER, "a1");

        expect(captured?.snapshot).toMatchObject({ recurringExpenseIds: ["r1"], savingsGoalIds: ["g1"], savingsContributionIds: ["s1", "s2"] });
        expect(captured?.summary).toEqual({ name: "Cash", type: "CASH", currencyCode: "LAK", openingBalance: 500 });
        expect(fake.writes()).toEqual(["financeAccount.delete"]);
    });

    it("comes back non-default when another account became the default", async () => {
        const fake = fakeDb({ "financeAccount.findFirst": () => ({ id: "a2" }) });
        await accountHandler.restore(fake.db, actor(), {
            account: account("a1", { isDefault: true }) as never,
            recurringExpenseIds: ["r1"],
            savingsGoalIds: [],
            savingsContributionIds: ["s1"],
        });

        expect(fake.args("financeAccount.create")[0]).toMatchObject({ data: { id: "a1", isDefault: false } });
        // Links back only rows still unlinked and still the user's
        expect(fake.args("recurringExpense.updateMany")[0]).toEqual({
            where: { id: { in: ["r1"] }, userId: USER, accountId: null },
            data: { accountId: "a1" },
        });
        expect(fake.args("savingsContribution.updateMany")[0]).toEqual({
            where: { id: { in: ["s1"] }, accountId: null, savingsGoal: { userId: USER } },
            data: { accountId: "a1" },
        });
        expect(fake.names()).not.toContain("savingsGoal.updateMany"); // nothing to link
    });

    it("stays the default when no other account is", async () => {
        const fake = fakeDb();
        await accountHandler.restore(fake.db, actor(), {
            account: account("a1", { isDefault: true }) as never,
            recurringExpenseIds: [],
            savingsGoalIds: [],
            savingsContributionIds: [],
        });
        expect(fake.args("financeAccount.create")[0]).toMatchObject({ data: { isDefault: true } });
    });
});

describe("trash: category", () => {
    const snapshot = (extra: Record<string, unknown> = {}) =>
        ({
            category,
            transactionIds: ["t1", "t2"],
            recurringExpenseIds: [],
            budgets: [
                { id: "b1", monthlyBudgetId: "m1", categoryId: "c1", plannedAmount: 10n, createdAt: at, updatedAt: at },
                { id: "b2", monthlyBudgetId: "m-gone", categoryId: "c1", plannedAmount: 20n, createdAt: at, updatedAt: at },
            ],
            ...extra,
        }) as never;

    it("stops with a message when the name is taken (any letter case), and writes nothing", async () => {
        const fake = fakeDb({ "category.findFirst": () => ({ id: "other" }) });
        const error = await errorOf(categoryHandler.restore(fake.db, actor(), snapshot()));

        expect(error?.code).toBe("CONFLICT");
        expect(error?.message).toContain("same name and type");
        expect(fake.args("category.findFirst")[0]).toMatchObject({
            where: { userId: USER, type: "EXPENSE", name: { equals: "Food", mode: "insensitive" } },
        });
        expect(fake.writes()).toEqual([]);
    });

    it("gives the message in Lao", async () => {
        const fake = fakeDb({ "category.findFirst": () => ({ id: "other" }) });
        const error = await errorOf(categoryHandler.restore(fake.db, actor("lo"), snapshot()));
        expect(error?.message).toContain("ມີໝວດໝູ່ທີ່ມີຊື່");
    });

    it("links back the transactions and only the budget lines whose month still exists", async () => {
        const fake = fakeDb({ "monthlyBudget.findMany": () => [{ id: "m1" }] });
        await categoryHandler.restore(fake.db, actor(), snapshot());

        expect(fake.args("transaction.updateMany")[0]).toEqual({
            where: { id: { in: ["t1", "t2"] }, userId: USER, categoryId: null },
            data: { categoryId: "c1" },
        });
        expect(fake.args("categoryBudget.createMany")[0]).toMatchObject({ data: [{ id: "b1" }] });
    });

    it("links back a large number of transactions in several queries", async () => {
        const many = Array.from({ length: 12_001 }, (_, index) => `t${index}`);
        const fake = fakeDb();
        await categoryHandler.restore(fake.db, actor(), snapshot({ transactionIds: many, budgets: [] }));

        const chunks = fake.args("transaction.updateMany").map((a) => ((a.where as { id: { in: string[] } }).id.in).length);
        expect(chunks).toEqual([5000, 5000, 2001]);
    });
});

describe("trash: debt", () => {
    it("deletes the debt (payments by cascade) before the payment transactions", async () => {
        const fake = fakeDb({
            "debt.findFirst": () => ({ ...debtRow, payments: [payment, { ...payment, id: "p2", transactionId: "t2", amount: 100n }] }),
            "transaction.findMany": () => [],
        });
        const captured = await debtHandler.capture(fake.db, USER, "d1");

        expect(fake.writes()).toEqual(["debt.delete", "transaction.deleteMany"]);
        expect(fake.args("transaction.deleteMany")[0]).toEqual({ where: { id: { in: ["t1", "t2"] } } });
        expect(captured?.summary).toMatchObject({ principalAmount: 1000, paidAmount: 500, paymentCount: 2 });
    });

    it("stops with a message when an account of a payment is gone, and writes nothing", async () => {
        const fake = fakeDb({ "financeAccount.count": () => 0 });
        const error = await errorOf(
            debtHandler.restore(fake.db, actor(), { debt: debtRow, payments: [payment], transactions: [paymentTx] } as never)
        );

        expect(error?.code).toBe("CONFLICT");
        expect(error?.message).toContain("Restore that account first");
        expect(fake.writes()).toEqual([]);
    });

    it("restores debt, transactions then payments; a deleted contact becomes no link", async () => {
        const fake = fakeDb({ "financeAccount.count": () => 1 });
        await debtHandler.restore(fake.db, actor(), { debt: debtRow, payments: [payment], transactions: [paymentTx] } as never);

        expect(fake.writes()).toEqual(["debt.create", "transaction.create", "debtPayment.createMany"]);
        expect(fake.args("debt.create")[0]).toMatchObject({ data: { id: "d1", contactId: null } });
        expect(fake.args("transaction.create")[0]).toMatchObject({ data: { id: "t1", amount: 400n } });
    });
});

describe("trash: savings goal", () => {
    const contribution = (id: string, extra: Record<string, unknown>) => ({
        id, savingsGoalId: "g1", accountId: null, transactionId: null, amount: 100n, note: null, contributedAt: at, createdAt: at, ...extra,
    });
    const goal = {
        id: "g1", userId: USER, title: "Trip", description: null, targetAmount: 1000n, targetDate: null,
        accountId: "a-gone", isCompleted: false, createdAt: at, updatedAt: at,
    };

    it("sums the contributions into the summary", async () => {
        const fake = fakeDb({
            "savingsGoal.findFirst": () => ({ ...goal, contributions: [contribution("s1", { amount: 300n }), contribution("s2", { amount: -50n })] }),
        });
        const captured = await savingsGoalHandler.capture(fake.db, USER, "g1");
        expect(captured?.summary).toEqual({ title: "Trip", targetAmount: 1000, savedAmount: 250, targetDate: null });
        expect(fake.writes()).toEqual(["savingsGoal.delete"]);
    });

    it("drops links to accounts gone and to transactions another contribution took", async () => {
        const fake = fakeDb({
            "financeAccount.findMany": () => [{ id: "a1" }],
            "transaction.findMany": () => [{ id: "t-free" }],
        });
        await savingsGoalHandler.restore(fake.db, actor(), {
            goal,
            contributions: [
                contribution("s1", { accountId: "a1", transactionId: "t-free" }),
                contribution("s2", { accountId: "a-gone", transactionId: "t-taken" }),
            ],
        } as never);

        expect(fake.args("savingsGoal.create")[0]).toMatchObject({ data: { id: "g1", accountId: null } });
        expect(fake.args("transaction.findMany")[0]).toMatchObject({
            where: { id: { in: ["t-free", "t-taken"] }, userId: USER, savingsContribution: { is: null } },
        });
        expect(fake.args("savingsContribution.createMany")[0]).toMatchObject({
            data: [
                { id: "s1", accountId: "a1", transactionId: "t-free" },
                { id: "s2", accountId: null, transactionId: null },
            ],
        });
    });
});

// ----- single rows: budget line, debt payment, savings contribution -----

const sumOf = (amount: bigint) => () => ({ _sum: { amount } });

describe("trash: budget line", () => {
    const budget = { id: "b1", monthlyBudgetId: "m1", categoryId: "c1", plannedAmount: 300n, createdAt: at, updatedAt: at };
    const found = (extra: Record<string, () => unknown> = {}) =>
        fakeDb({ "monthlyBudget.findFirst": () => ({ id: "m1" }), "category.findFirst": () => ({ id: "c1" }), ...extra });

    it("keeps month and category in the summary", async () => {
        const fake = fakeDb({
            "categoryBudget.findFirst": () => ({ ...budget, monthlyBudget: { month: 12, year: 2026 }, category: { name: "Food" } }),
        });
        const captured = await categoryBudgetHandler.capture(fake.db, USER, "b1");
        expect(fake.args("categoryBudget.findFirst")[0]).toMatchObject({ where: { id: "b1", monthlyBudget: { userId: USER } } });
        expect(captured?.summary).toEqual({ categoryName: "Food", month: 12, year: 2026, plannedAmount: 300 });
        expect(fake.writes()).toEqual(["categoryBudget.delete"]);
    });

    it("stops when the month, the category, or a line for that category is missing or taken", async () => {
        const cases: [ReturnType<typeof fakeDb>, string][] = [
            [fakeDb({ "category.findFirst": () => ({ id: "c1" }) }), "monthly budget of this line"],
            [fakeDb({ "monthlyBudget.findFirst": () => ({ id: "m1" }) }), "Restore the category first"],
            [found({ "categoryBudget.findFirst": () => ({ id: "other" }) }), "already has a budget line"],
        ];
        for (const [fake, words] of cases) {
            const error = await errorOf(categoryBudgetHandler.restore(fake.db, actor(), { budget } as never));
            expect(error?.code).toBe("CONFLICT");
            expect(error?.message).toContain(words);
            expect(fake.writes()).toEqual([]);
        }
    });

    it("puts the line back when its month and category are there", async () => {
        const fake = found();
        await categoryBudgetHandler.restore(fake.db, actor(), { budget } as never);
        expect(fake.args("categoryBudget.create")[0]).toEqual({ data: budget });
    });
});

describe("trash: debt payment", () => {
    const debt = (extra: Record<string, unknown> = {}) => () => ({ id: "d1", status: "ACTIVE", principalAmount: 1000n, ...extra });

    it("deletes the payment before its transaction", async () => {
        const fake = fakeDb({
            "debtPayment.findFirst": () => ({
                ...payment,
                debt: { personName: "Noy", direction: "MONEY_I_OWE" },
                account: { name: "Cash", currencyCode: "LAK" },
            }),
            "transaction.findFirst": () => ({
                ...paymentTx.transaction,
                account: { name: "Cash", currencyCode: "LAK" },
                category: null,
                attachments: [],
                savingsContribution: null,
                recurringLog: null,
            }),
        });
        const captured = await debtPaymentHandler.capture(fake.db, USER, "p1");

        expect(fake.writes()).toEqual(["debtPayment.delete", "transaction.delete"]);
        expect(captured?.summary).toEqual({
            direction: "MONEY_I_OWE", personName: "Noy", amount: 400, paidAt: "2026-12-01", accountName: "Cash", currencyCode: "LAK",
        });
    });

    it("follows the add-payment rules, and writes nothing when one fails", async () => {
        const cases: [ReturnType<typeof fakeDb>, string][] = [
            [fakeDb(), "Restore the debt first"],
            [fakeDb({ "debt.findFirst": debt({ status: "CANCELLED" }), "debtPayment.aggregate": sumOf(0n) }), "no longer active"],
            [fakeDb({ "debt.findFirst": debt(), "debtPayment.aggregate": sumOf(700n) }), "pay more than the debt"],
            [fakeDb({ "debt.findFirst": debt(), "debtPayment.aggregate": sumOf(0n) }), "account of this transaction"],
        ];
        for (const [fake, words] of cases) {
            const error = await errorOf(debtPaymentHandler.restore(fake.db, actor(), { payment, transaction: paymentTx } as never));
            expect(error?.code).toBe("CONFLICT");
            expect(error?.message).toContain(words);
            expect(fake.writes()).toEqual([]);
        }
    });

    it("restores transaction then payment, and marks the debt paid when it is", async () => {
        const fake = fakeDb({ "debt.findFirst": debt(), "debtPayment.aggregate": sumOf(600n), "financeAccount.count": () => 1 });
        await debtPaymentHandler.restore(fake.db, actor(), { payment, transaction: paymentTx } as never);

        expect(fake.writes()).toEqual(["transaction.create", "debtPayment.create", "debt.update"]);
        expect(fake.args("debt.update")[0]).toEqual({ where: { id: "d1" }, data: { status: "PAID" } });
    });

    it("leaves the status alone while the debt is not fully paid", async () => {
        const fake = fakeDb({ "debt.findFirst": debt(), "debtPayment.aggregate": sumOf(100n), "financeAccount.count": () => 1 });
        await debtPaymentHandler.restore(fake.db, actor(), { payment, transaction: paymentTx } as never);
        expect(fake.names()).not.toContain("debt.update");
    });
});

describe("trash: savings contribution", () => {
    const contribution = (extra: Record<string, unknown> = {}) => ({
        id: "s1", savingsGoalId: "g1", accountId: "a1", transactionId: "t1", amount: 300n, note: null,
        contributedAt: at, createdAt: at, ...extra,
    });
    const goal = () => ({ id: "g1", targetAmount: 1000n });

    it("stops when the goal is gone, or a withdrawal would take out more than is saved", async () => {
        const cases: [ReturnType<typeof fakeDb>, Record<string, unknown>, string][] = [
            [fakeDb(), {}, "Restore the goal first"],
            [fakeDb({ "savingsGoal.findFirst": goal, "savingsContribution.aggregate": sumOf(200n) }), { amount: -300n }, "more than the goal holds"],
        ];
        for (const [fake, extra, words] of cases) {
            const error = await errorOf(savingsContributionHandler.restore(fake.db, actor(), { contribution: contribution(extra) } as never));
            expect(error?.code).toBe("CONFLICT");
            expect(error?.message).toContain(words);
            expect(fake.writes()).toEqual([]);
        }
    });

    it("restores it, drops links that are gone or taken, and marks the goal completed", async () => {
        const fake = fakeDb({ "savingsGoal.findFirst": goal, "savingsContribution.aggregate": sumOf(800n) });
        await savingsContributionHandler.restore(fake.db, actor(), { contribution: contribution() } as never);

        expect(fake.args("savingsContribution.create")[0]).toMatchObject({ data: { id: "s1", accountId: null, transactionId: null } });
        expect(fake.args("savingsGoal.update")[0]).toEqual({ where: { id: "g1" }, data: { isCompleted: true } });
    });
});
