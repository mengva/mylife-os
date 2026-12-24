import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [{ FinanceDebtsServices: Debts }, { FinanceDebtsRepository: Repo }, { FinanceAccountsRepository: AccountsRepo }, { TrashServices }, { prisma }] =
    await Promise.all([
        import("./debts.services"),
        import("./debts.repository"),
        import("../accounts/accounts.repository"),
        import("@/server/modules/settings/trash/trash.services"),
        import("@/server/config/config.db"),
    ]);

const USER = "11111111-1111-4111-8111-111111111111";
const actor = (locale: "en" | "lo" = "en") => ({ userId: USER, locale });
const TX = { tx: true };
const at = new Date("2026-12-01T00:00:00.000Z");

const debt = (extra: Record<string, unknown> = {}) => ({
    id: "d1", userId: USER, direction: "MONEY_I_OWE", personName: "Noy", title: null, description: null,
    principalAmount: 1000n, dueDate: null, status: "ACTIVE", _count: { payments: 0 }, createdAt: at, ...extra,
});
const paymentInput = { debtId: "d1", accountId: "a1", amount: 400, paidAt: "2026-12-10" };

const { patch, restore } = createPatcher();

/** Records every write of a payment; the account is the caller's and active. */
const paymentWrites = () => {
    patch(AccountsRepo, "findById", async () => ({ id: "a1", isActive: true }));
    const createTransaction = mock(async (data: Record<string, unknown>) => ({ id: "t1", ...data }));
    const createPayment = mock(async (data: Record<string, unknown>) => ({ id: "p1", ...data, account: { name: "Cash" } }));
    const update = mock(async () => debt());
    patch(Repo, "createTransaction", createTransaction);
    patch(Repo, "createPayment", createPayment);
    patch(Repo, "update", update);
    return { createTransaction, createPayment, update };
};

beforeEach(() => {
    patch(prisma, "$transaction", async (handler: (tx: unknown) => unknown) => handler(TX));
});
afterEach(restore);

describe("debts: payments", () => {
    it("records money I owe as an EXPENSE from the account, in the same transaction", async () => {
        patch(Repo, "findById", async () => debt());
        patch(Repo, "sumPaid", async () => 0n);
        const { createTransaction, createPayment, update } = paymentWrites();

        const dto = await Debts.addPayment(actor(), paymentInput);

        const paidAt = new Date("2026-12-10T12:00:00.000Z");
        expect(createTransaction).toHaveBeenCalledWith(
            { userId: USER, accountId: "a1", type: "EXPENSE", amount: 400n, note: expect.stringContaining("Noy"), transactionAt: paidAt },
            TX
        );
        expect(createPayment).toHaveBeenCalledWith(
            { debtId: "d1", accountId: "a1", transactionId: "t1", amount: 400n, paidAt, note: null },
            TX
        );
        expect(update).not.toHaveBeenCalled(); // still ACTIVE: 400 of 1000 paid
        expect(dto).toMatchObject({ id: "p1", amount: 400, paidAt: "2026-12-10", accountName: "Cash" });
    });

    it("records money owed to me as INCOME", async () => {
        patch(Repo, "findById", async () => debt({ direction: "MONEY_OWED_TO_ME" }));
        patch(Repo, "sumPaid", async () => 0n);
        const { createTransaction } = paymentWrites();

        await Debts.addPayment(actor(), { ...paymentInput, note: "first part" });

        expect(createTransaction.mock.calls[0]?.[0]).toMatchObject({ type: "INCOME", note: "first part" });
    });

    it("marks the debt PAID when the last payment covers the rest", async () => {
        patch(Repo, "findById", async () => debt());
        patch(Repo, "sumPaid", async () => 600n);
        const { update } = paymentWrites();

        await Debts.addPayment(actor(), paymentInput);

        expect(update).toHaveBeenCalledWith("d1", { status: "PAID" }, TX);
    });

    it("refuses a payment larger than what is left, in the caller's language", async () => {
        patch(Repo, "findById", async () => debt());
        patch(Repo, "sumPaid", async () => 700n);
        const { createTransaction } = paymentWrites();

        const en = await errorOf(Debts.addPayment(actor("en"), paymentInput));
        const lo = await errorOf(Debts.addPayment(actor("lo"), paymentInput));

        expect(en?.code).toBe("BAD_REQUEST");
        expect(lo?.code).toBe("BAD_REQUEST");
        expect(lo?.message).not.toBe(en?.message);
        expect(createTransaction).not.toHaveBeenCalled();
    });

    it("refuses payments on a debt that is not ACTIVE", async () => {
        patch(Repo, "findById", async () => debt({ status: "CANCELLED" }));
        const { createTransaction } = paymentWrites();

        expect((await errorOf(Debts.addPayment(actor(), paymentInput)))?.code).toBe("BAD_REQUEST");
        expect(createTransaction).not.toHaveBeenCalled();
    });

    it("re-opens a PAID debt when a payment is removed", async () => {
        patch(Repo, "findPayment", async () => ({ id: "p1", debtId: "d1" }));
        const trash = mock(async () => "trash-1");
        patch(TrashServices, "moveToTrash", trash);
        patch(Repo, "findById", async () => debt({ status: "PAID" }));
        patch(Repo, "sumPaid", async () => 600n);
        const update = mock(async () => debt());
        patch(Repo, "update", update);

        expect(await Debts.removePayment(actor(), { debtPaymentId: "p1" })).toEqual({ id: "p1", trashItemId: "trash-1" });
        expect(trash).toHaveBeenCalledWith(TX, USER, "debtPayment", "p1");
        expect(update).toHaveBeenCalledWith("d1", { status: "ACTIVE" }, TX);
    });
});

describe("debts: update and list", () => {
    it("refuses an amount below what has already been paid", async () => {
        patch(Repo, "findById", async () => debt());
        patch(Repo, "sumPaid", async () => 600n);
        const update = mock(async () => debt());
        patch(Repo, "update", update);

        const error = await errorOf(Debts.update(actor(), { debtId: "d1", principalAmount: 500 } as never));

        expect(error?.code).toBe("BAD_REQUEST");
        expect(update).not.toHaveBeenCalled();
    });

    it("sets PAID when the new amount equals what was paid, unless the user picks a status", async () => {
        patch(Repo, "findById", async () => debt());
        patch(Repo, "sumPaid", async () => 600n);
        const update = mock(async (_id: string, data: Record<string, unknown>) => debt(data));
        patch(Repo, "update", update);

        await Debts.update(actor(), { debtId: "d1", principalAmount: 600 } as never);
        await Debts.update(actor(), { debtId: "d1", principalAmount: 600, status: "CANCELLED" } as never);

        expect(update.mock.calls[0]?.[1]).toMatchObject({ principalAmount: 600n, status: "PAID" });
        expect(update.mock.calls[1]?.[1]).toMatchObject({ status: "CANCELLED" });
    });

    it("totals only what is still owed on ACTIVE debts", async () => {
        patch(Repo, "findMany", async () => [
            debt({ id: "d1" }),
            debt({ id: "d2", direction: "MONEY_OWED_TO_ME", principalAmount: 300n }),
            debt({ id: "d3", status: "CANCELLED", principalAmount: 9999n }),
        ]);
        patch(Repo, "sumPaidByDebt", async () => [{ debtId: "d1", _sum: { amount: 250n } }]);

        const result = await Debts.list(actor(), {} as never);

        expect(result.totals).toEqual({ iOwe: 750, owedToMe: 300 });
        expect(result.items.find((d) => d.id === "d1")).toMatchObject({ paidAmount: 250, remainingAmount: 750 });
    });

    it("flags an ACTIVE debt past its due date as overdue", async () => {
        patch(Repo, "findMany", async () => [
            debt({ id: "late", dueDate: new Date("2000-01-01T00:00:00.000Z") }),
            debt({ id: "paid-late", status: "PAID", dueDate: new Date("2000-01-01T00:00:00.000Z") }),
        ]);
        patch(Repo, "sumPaidByDebt", async () => []);

        const { items } = await Debts.list(actor(), {} as never);

        expect(items.map((d) => [d.id, d.isOverdue])).toEqual([["late", true], ["paid-late", false]]);
    });
});
