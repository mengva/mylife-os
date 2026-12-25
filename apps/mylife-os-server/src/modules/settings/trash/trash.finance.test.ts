import { describe, expect, it } from "bun:test";
import { money } from "@/server/utils/util.testHelpers";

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
    recurringExpenseHandler,
    savingsContributionHandler,
    savingsGoalHandler,
} = await import("./trash.handlers.finance");
const { errorOf, fakeDb } = await import("./trash.test.utils");

const USER = "11111111-1111-4111-8111-111111111111";
const actor = (locale: "en" | "lo" = "en") => ({ userId: USER, locale, ipAddress: null, userAgent: null });
const at = new Date("2026-12-01T00:00:00.000Z");

const account = (id: string, extra: Record<string, unknown> = {}) => ({
    id, userId: USER, name: "Cash", type: "CASH", currencyCode: "LAK", openingBalance: money(500), note: null,
    isDefault: false, isActive: true, createdAt: at, updatedAt: at, ...extra,
});
const category = { id: "c1", userId: USER, name: "Food", type: "EXPENSE", bucket: null, icon: null, color: null, isShared: false, isActive: true, createdAt: at, updatedAt: at };
const debtRow = {
    id: "d1", userId: USER, direction: "MONEY_I_OWE", personName: "Noy", contactId: "k1", title: null, description: null, currencyCode: "THB",
    principalAmount: money(1000), dueDate: null, status: "ACTIVE", createdAt: at, updatedAt: at,
};
const payment = { id: "p1", debtId: "d1", accountId: "a1", transactionId: "t1", amount: money(400), paidAt: at, note: null, createdAt: at };
const paymentTx = {
    transaction: {
        id: "t1", userId: USER, accountId: "a1", categoryId: null, type: "EXPENSE", bucket: "NEEDS", amount: money(400), note: null,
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
                { id: "b1", monthlyBudgetId: "m1", categoryId: "c1", plannedAmount: money(10), createdAt: at, updatedAt: at },
                { id: "b2", monthlyBudgetId: "m-gone", categoryId: "c1", plannedAmount: money(20), createdAt: at, updatedAt: at },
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
            "debt.findFirst": () => ({ ...debtRow, payments: [payment, { ...payment, id: "p2", transactionId: "t2", amount: money(100) }] }),
            "transaction.findMany": () => [],
        });
        const captured = await debtHandler.capture(fake.db, USER, "d1");

        expect(fake.writes()).toEqual(["debt.delete", "transaction.deleteMany"]);
        expect(fake.args("transaction.deleteMany")[0]).toEqual({ where: { id: { in: ["t1", "t2"] } } });
        expect(captured?.summary).toMatchObject({ currencyCode: "THB", principalAmount: 1000, paidAmount: 500, paymentCount: 2 });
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

    it("stops when an account of a payment now uses another currency, and writes nothing", async () => {
        const accountNow = (currencyCode: string) =>
            fakeDb({ "financeAccount.count": () => 1, "financeAccount.findMany": () => [{ id: "a1", currencyCode }] });
        const snapshot = { debt: debtRow, payments: [payment], transactions: [{ ...paymentTx, currencyCode: "LAK" }] } as never;

        const changed = accountNow("USD");
        const error = await errorOf(debtHandler.restore(changed.db, actor(), snapshot));
        expect(error?.code).toBe("CONFLICT");
        expect(error?.message).toContain("now uses another currency");
        expect(changed.writes()).toEqual([]);

        const same = accountNow("LAK");
        await debtHandler.restore(same.db, actor(), snapshot);
        expect(same.writes()).toContain("debt.create");
    });

    it("restores debt, transactions then payments; a deleted contact becomes no link", async () => {
        const fake = fakeDb({ "financeAccount.count": () => 1 });
        await debtHandler.restore(fake.db, actor(), { debt: debtRow, payments: [payment], transactions: [paymentTx] } as never);

        expect(fake.writes()).toEqual(["debt.create", "transaction.create", "debtPayment.createMany"]);
        expect(fake.args("debt.create")[0]).toMatchObject({ data: { id: "d1", contactId: null } });
        expect(fake.args("transaction.create")[0]).toMatchObject({ data: { id: "t1", amount: money(400) } });
    });
});

describe("trash: recurring item", () => {
    const recurring = {
        id: "r1", userId: USER, title: "Rent", type: "EXPENSE", amount: money(50.5), currencyCode: "USD", bucket: "NEEDS",
        categoryId: "c1", accountId: "a1", interval: "MONTHLY", startDate: at, endDate: null, nextDueAt: at, lastGeneratedAt: at,
        sharedWith: null, isActive: true, createdAt: at, updatedAt: at,
    };
    const log = (id: string, transactionId: string | null) => ({ id, recurringExpenseId: "r1", transactionId, dueAt: at, generatedAt: at, createdAt: at });
    const logs = [log("l1", "t-free"), log("l2", "t-taken"), log("l3", null)];

    it("keeps its history and leaves the transactions alone", async () => {
        const fake = fakeDb({ "recurringExpense.findFirst": () => ({ ...recurring, logs }) });
        const captured = await recurringExpenseHandler.capture(fake.db, USER, "r1");

        expect(fake.args("recurringExpense.findFirst")[0]).toMatchObject({ where: { id: "r1", userId: USER } });
        expect(captured).toEqual({
            entityId: "r1",
            summary: { title: "Rent", type: "EXPENSE", amount: 50.5, currencyCode: "USD", interval: "MONTHLY", startDate: "2026-12-01", endDate: null },
            snapshot: { recurringExpense: recurring, logs } as never,
        });
        expect(fake.writes()).toEqual(["recurringExpense.delete"]);
    });

    it("finds nothing to delete for another user", async () => {
        const fake = fakeDb();
        expect(await recurringExpenseHandler.capture(fake.db, USER, "r1")).toBeNull();
        expect(fake.writes()).toEqual([]);
    });

    it("comes back with its links", async () => {
        const fake = fakeDb({
            "financeAccount.findMany": () => [{ id: "a1" }],
            "category.findFirst": () => ({ id: "c1" }),
            "transaction.findMany": () => [{ id: "t-free" }],
        });
        await recurringExpenseHandler.restore(fake.db, actor(), { recurringExpense: recurring, logs } as never);

        expect(fake.args("recurringExpense.create")[0]).toEqual({ data: recurring });
        // A transaction deleted since, or taken by another date, is not linked
        expect(fake.args("transaction.findMany")[0]).toMatchObject({
            where: { id: { in: ["t-free", "t-taken"] }, userId: USER, recurringLog: { is: null } },
        });
        expect(fake.args("recurringExpenseLog.createMany")[0]).toEqual({ data: [logs[0], { ...logs[1], transactionId: null }, logs[2]] });
    });

    it("comes back without an account and category deleted since", async () => {
        const fake = fakeDb();
        await recurringExpenseHandler.restore(fake.db, actor(), { recurringExpense: recurring, logs: [] } as never);
        expect(fake.args("recurringExpense.create")[0]).toMatchObject({ data: { id: "r1", accountId: null, categoryId: null } });
        expect(fake.names()).not.toContain("recurringExpenseLog.createMany");
    });
});

describe("trash: savings goal", () => {
    const contribution = (id: string, extra: Record<string, unknown>) => ({
        id, savingsGoalId: "g1", accountId: null, transactionId: null, amount: money(100), note: null, contributedAt: at, createdAt: at, ...extra,
    });
    const goal = {
        id: "g1", userId: USER, title: "Trip", description: null, currencyCode: "USD", targetAmount: money(1000), targetDate: null,
        accountId: "a-gone", isCompleted: false, createdAt: at, updatedAt: at,
    };

    it("sums the contributions into the summary", async () => {
        const fake = fakeDb({
            "savingsGoal.findFirst": () => ({ ...goal, contributions: [contribution("s1", { amount: money(300) }), contribution("s2", { amount: money(-50) })] }),
        });
        const captured = await savingsGoalHandler.capture(fake.db, USER, "g1");
        expect(captured?.summary).toEqual({ title: "Trip", currencyCode: "USD", targetAmount: 1000, savedAmount: 250, targetDate: null });
        expect(fake.writes()).toEqual(["savingsGoal.delete"]);
    });

    it("deletes the transactions the contributions created, so the money is back on the accounts", async () => {
        const fake = fakeDb({
            "savingsGoal.findFirst": () => ({ ...goal, contributions: [contribution("s1", { accountId: "a1", transactionId: "t1" }), contribution("s2", {})] }),
            "transaction.findMany": () => [{
                ...paymentTx.transaction, account: { name: "Cash", currencyCode: "LAK" }, category: null, attachments: [],
                savingsContribution: { id: "s1" }, recurringLog: null,
            }],
        });
        const captured = await savingsGoalHandler.capture(fake.db, USER, "g1");
        expect(fake.args("transaction.findMany")[0]).toMatchObject({ where: { id: { in: ["t1"] }, userId: USER } });
        expect(fake.args("transaction.deleteMany")[0]).toEqual({ where: { id: { in: ["t1"] }, userId: USER } });
        expect(fake.names().indexOf("savingsGoal.delete")).toBeLessThan(fake.names().indexOf("transaction.deleteMany"));

        // Undo: the transaction, the goal, then the contributions with their link.
        const back = fakeDb({
            "financeAccount.count": () => 1, "financeAccount.findMany": () => [{ id: "a1", currencyCode: "LAK" }], "transaction.findMany": () => [{ id: "t1" }],
        });
        await savingsGoalHandler.restore(back.db, actor(), captured?.snapshot as never);
        expect(back.writes()).toEqual(["transaction.create", "savingsGoal.create", "savingsContribution.createMany"]);
        expect(back.args("savingsContribution.createMany")[0]).toMatchObject({
            data: [{ id: "s1", accountId: "a1", transactionId: "t1" }, { id: "s2", accountId: null, transactionId: null }],
        });

        // Not while an account is missing or uses another currency.
        for (const [answers, words] of [
            [{}, "ບັນຊີທີ່ໃຊ້ກັບເງິນອອມ"],
            [{ "financeAccount.count": () => 1, "financeAccount.findMany": () => [{ id: "a1", currencyCode: "THB" }] }, "ສະກຸນເງິນອື່ນ"],
        ] as const) {
            const stopped = fakeDb(answers);
            const error = await errorOf(savingsGoalHandler.restore(stopped.db, actor("lo"), captured?.snapshot as never));
            expect(error).toMatchObject({ code: "CONFLICT", message: expect.stringContaining(words) });
            expect(stopped.writes()).toEqual([]);
        }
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

const sumOf = (amount: ReturnType<typeof money>) => () => ({ _sum: { amount } });

describe("trash: budget line", () => {
    const budget = { id: "b1", monthlyBudgetId: "m1", categoryId: "c1", plannedAmount: money(300), createdAt: at, updatedAt: at };
    const found = (extra: Record<string, () => unknown> = {}) =>
        fakeDb({ "monthlyBudget.findFirst": () => ({ id: "m1" }), "category.findFirst": () => ({ id: "c1" }), ...extra });

    it("keeps month and category in the summary", async () => {
        const fake = fakeDb({
            "categoryBudget.findFirst": () => ({ ...budget, monthlyBudget: { month: 12, year: 2026, currencyCode: "THB" }, category: { name: "Food" } }),
        });
        const captured = await categoryBudgetHandler.capture(fake.db, USER, "b1");
        expect(fake.args("categoryBudget.findFirst")[0]).toMatchObject({ where: { id: "b1", monthlyBudget: { userId: USER } } });
        expect(captured?.summary).toEqual({ categoryName: "Food", month: 12, year: 2026, currencyCode: "THB", plannedAmount: 300 });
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
    const debt = (extra: Record<string, unknown> = {}) => () => ({ id: "d1", status: "ACTIVE", currencyCode: "LAK", principalAmount: money(1000), ...extra });

    it("deletes the payment before its transaction", async () => {
        const fake = fakeDb({
            "debtPayment.findFirst": () => ({
                ...payment,
                debt: { personName: "Noy", direction: "MONEY_I_OWE", currencyCode: "THB" },
                account: { name: "Cash" },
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
            direction: "MONEY_I_OWE", personName: "Noy", amount: 400, paidAt: "2026-12-01", accountName: "Cash", currencyCode: "THB", // the debt's, not the account's
        });
        expect(captured?.snapshot).toMatchObject({ debtCurrencyCode: "THB", transaction: { currencyCode: "LAK" } });
    });

    it("stops when the debt changed its currency since, and writes nothing", async () => {
        const restoreInto = async (now: string, debtCurrencyCode?: string) => {
            const fake = fakeDb({
                "debt.findFirst": debt({ currencyCode: now }), "debtPayment.aggregate": sumOf(money(0)), "financeAccount.count": () => 1,
            });
            const error = await errorOf(debtPaymentHandler.restore(fake.db, actor(), { payment, debtCurrencyCode, transaction: paymentTx } as never));
            return { error, writes: fake.writes() };
        };
        const changed = await restoreInto("USD", "THB");
        expect(changed.error).toMatchObject({ code: "CONFLICT", message: expect.stringContaining("debt or savings goal of this item now uses another currency") });
        expect(changed.writes).toEqual([]);
        expect((await restoreInto("THB", "THB")).error).toBeNull();
        // Trashed before debts had a currency: it was kip.
        expect((await restoreInto("LAK")).error).toBeNull();
        expect((await restoreInto("USD")).error?.code).toBe("CONFLICT");
    });

    it("follows the add-payment rules, and writes nothing when one fails", async () => {
        const cases: [ReturnType<typeof fakeDb>, string][] = [
            [fakeDb(), "Restore the debt first"],
            [fakeDb({ "debt.findFirst": debt({ status: "CANCELLED" }), "debtPayment.aggregate": sumOf(money(0)) }), "no longer active"],
            [fakeDb({ "debt.findFirst": debt(), "debtPayment.aggregate": sumOf(money(700)) }), "pay more than the debt"],
            [fakeDb({ "debt.findFirst": debt(), "debtPayment.aggregate": sumOf(money(0)) }), "account of this transaction"],
        ];
        for (const [fake, words] of cases) {
            const error = await errorOf(debtPaymentHandler.restore(fake.db, actor(), { payment, transaction: paymentTx } as never));
            expect(error?.code).toBe("CONFLICT");
            expect(error?.message).toContain(words);
            expect(fake.writes()).toEqual([]);
        }
    });

    it("restores transaction then payment, and marks the debt paid when it is", async () => {
        const fake = fakeDb({ "debt.findFirst": debt(), "debtPayment.aggregate": sumOf(money(600)), "financeAccount.count": () => 1 });
        await debtPaymentHandler.restore(fake.db, actor(), { payment, transaction: paymentTx } as never);

        expect(fake.writes()).toEqual(["transaction.create", "debtPayment.create", "debt.update"]);
        expect(fake.args("debt.update")[0]).toEqual({ where: { id: "d1" }, data: { status: "PAID" } });
    });

    it("stops when the account now uses another currency, and writes nothing", async () => {
        const fake = fakeDb({
            "debt.findFirst": debt(), "debtPayment.aggregate": sumOf(money(0)),
            "financeAccount.count": () => 1, "financeAccount.findMany": () => [{ id: "a1", currencyCode: "THB" }],
        });
        const error = await errorOf(
            debtPaymentHandler.restore(fake.db, actor(), { payment, transaction: { ...paymentTx, currencyCode: "LAK" } } as never)
        );
        expect(error?.message).toContain("now uses another currency");
        expect(fake.writes()).toEqual([]);
    });

    it("compares amounts as numbers, not as text (900 of 1000 is not more than the debt)", async () => {
        const fake = fakeDb({ "debt.findFirst": debt(), "debtPayment.aggregate": sumOf(money(500)), "financeAccount.count": () => 1 });
        await debtPaymentHandler.restore(fake.db, actor(), { payment, transaction: paymentTx } as never);
        expect(fake.names()).toContain("debtPayment.create");
        expect(fake.names()).not.toContain("debt.update"); // still active
    });

    it("leaves the status alone while the debt is not fully paid", async () => {
        const fake = fakeDb({ "debt.findFirst": debt(), "debtPayment.aggregate": sumOf(money(100)), "financeAccount.count": () => 1 });
        await debtPaymentHandler.restore(fake.db, actor(), { payment, transaction: paymentTx } as never);
        expect(fake.names()).not.toContain("debt.update");
    });
});

describe("trash: savings contribution", () => {
    const contribution = (extra: Record<string, unknown> = {}) => ({
        id: "s1", savingsGoalId: "g1", accountId: "a1", transactionId: "t1", amount: money(300), note: null,
        contributedAt: at, createdAt: at, ...extra,
    });
    const goal = () => ({ id: "g1", currencyCode: "LAK", targetAmount: money(1000) });

    it("keeps the currency of the goal, and stops when the goal changed it since", async () => {
        const capture = fakeDb({
            "savingsContribution.findFirst": () => ({ ...contribution(), savingsGoal: { title: "Trip", currencyCode: "USD" } }),
        });
        const captured = await savingsContributionHandler.capture(capture.db, USER, "s1");
        expect(captured?.summary).toMatchObject({ goalTitle: "Trip", currencyCode: "USD", amount: 300 });
        expect(captured?.snapshot).toMatchObject({ goalCurrencyCode: "USD" });

        const fake = fakeDb({ "savingsGoal.findFirst": goal, "savingsContribution.aggregate": sumOf(money(0)) });
        const error = await errorOf(savingsContributionHandler.restore(fake.db, actor("lo"), captured?.snapshot as never));
        expect(error).toMatchObject({ code: "CONFLICT", message: expect.stringContaining("ໜີ້ ຫຼື ເປົ້າໝາຍເງິນອອມ") });
        expect(fake.writes()).toEqual([]);
    });

    it("stops when the goal is gone, or a withdrawal would take out more than is saved", async () => {
        const cases: [ReturnType<typeof fakeDb>, Record<string, unknown>, string][] = [
            [fakeDb(), {}, "Restore the goal first"],
            [fakeDb({ "savingsGoal.findFirst": goal, "savingsContribution.aggregate": sumOf(money(200)) }), { amount: money(-300) }, "more than the goal holds"],
        ];
        for (const [fake, extra, words] of cases) {
            const error = await errorOf(savingsContributionHandler.restore(fake.db, actor(), { contribution: contribution(extra) } as never));
            expect(error?.code).toBe("CONFLICT");
            expect(error?.message).toContain(words);
            expect(fake.writes()).toEqual([]);
        }
    });

    it("deletes the transaction it created with it, and Undo puts both back", async () => {
        const fake = fakeDb({
            "savingsContribution.findFirst": () => ({ ...contribution(), savingsGoal: { title: "Trip", currencyCode: "LAK" } }),
            "transaction.findFirst": () => ({
                ...paymentTx.transaction, account: { name: "Cash", currencyCode: "LAK" }, category: null, attachments: [],
                savingsContribution: { id: "s1" }, recurringLog: null,
            }),
        });
        const captured = await savingsContributionHandler.capture(fake.db, USER, "s1");
        expect(fake.args("transaction.findFirst")[0]).toMatchObject({ where: { id: "t1", userId: USER } });
        expect(fake.writes()).toEqual(["savingsContribution.delete", "transaction.delete"]);

        const answers = { "savingsGoal.findFirst": goal, "savingsContribution.aggregate": sumOf(money(0)) };
        const back = fakeDb({
            ...answers, "financeAccount.count": () => 1, "financeAccount.findMany": () => [{ id: "a1", currencyCode: "LAK" }], "transaction.findFirst": () => ({ id: "t1" }),
        });
        await savingsContributionHandler.restore(back.db, actor(), captured?.snapshot as never);
        expect(back.writes()).toEqual(["transaction.create", "savingsContribution.create", "savingsGoal.update"]);
        expect(back.args("transaction.create")[0]).toMatchObject({ data: { id: "t1", userId: USER, accountId: "a1", amount: money(400) } });
        expect(back.args("savingsContribution.create")[0]).toMatchObject({ data: { id: "s1", accountId: "a1", transactionId: "t1" } });

        for (const [extra, words] of [
            [{}, "account of this transaction no longer exists"],
            [{ "financeAccount.count": () => 1, "financeAccount.findMany": () => [{ id: "a1", currencyCode: "THB" }] }, "now uses another currency"],
        ] as const) {
            const stopped = fakeDb({ ...answers, ...extra });
            const error = await errorOf(savingsContributionHandler.restore(stopped.db, actor(), captured?.snapshot as never));
            expect(error).toMatchObject({ code: "CONFLICT", message: expect.stringContaining(words) });
            expect(stopped.writes()).toEqual([]);
        }
    });

    it("restores it, drops links that are gone or taken, and marks the goal completed", async () => {
        const fake = fakeDb({ "savingsGoal.findFirst": goal, "savingsContribution.aggregate": sumOf(money(800)) });
        await savingsContributionHandler.restore(fake.db, actor(), { contribution: contribution() } as never);

        expect(fake.args("savingsContribution.create")[0]).toMatchObject({ data: { id: "s1", accountId: null, transactionId: null } });
        expect(fake.args("savingsGoal.update")[0]).toEqual({ where: { id: "g1" }, data: { isCompleted: true } });
    });
});
