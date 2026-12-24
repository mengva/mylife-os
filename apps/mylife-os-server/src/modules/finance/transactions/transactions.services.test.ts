import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [
    { FinanceTransactionsServices: Transactions },
    { FinanceTransactionsRepository: Repo },
    { FinanceAccountsRepository: AccountsRepo },
    { FinanceCategoriesRepository: CategoriesRepo },
    { TrashServices },
] = await Promise.all([
    import("./transactions.services"),
    import("./transactions.repository"),
    import("../accounts/accounts.repository"),
    import("../categories/categories.repository"),
    import("@/server/modules/settings/trash/trash.services"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const actor = { userId: USER, locale: "en" as const };
const at = new Date("2026-12-01T00:00:00.000Z");

const account = (id: string, isActive = true) => ({ id, userId: USER, name: id, isActive, openingBalance: 0n });
const category = (id: string, extra: Record<string, unknown> = {}) => ({
    id, userId: USER, name: id, type: "EXPENSE", bucket: "WANTS", isActive: true, icon: null, color: null,
    _count: { transactions: 0 }, createdAt: at, ...extra,
});
const transaction = (extra: Record<string, unknown> = {}) => ({
    id: "t1", userId: USER, accountId: "a1", account: { name: "a1" }, categoryId: "c1", category: { name: "c1", icon: null, color: null },
    type: "EXPENSE", bucket: "WANTS", amount: 500n, note: null, totalBillAmount: null, sharedWith: null, isSettled: true,
    transactionAt: at, debtPayment: null, createdAt: at, ...extra,
});

const { patch, restore } = createPatcher();
afterEach(restore);

/** Repo.create / update echo what they were given back as a full row. */
const echoWrites = () => {
    const create = mock(async (data: Record<string, unknown>) => transaction({ ...data, account: { name: "a1" }, category: null }));
    const update = mock(async (_id: string, data: Record<string, unknown>) => transaction(data));
    patch(Repo, "create", create);
    patch(Repo, "update", update);
    return { create, update };
};

const createInput = { accountId: "a1", categoryId: "c1", type: "EXPENSE", amount: 500, transactionAt: "2026-12-05" };

describe("transactions: create", () => {
    it("takes the bucket from the category, never from the client", async () => {
        patch(AccountsRepo, "findById", async () => account("a1"));
        patch(CategoriesRepo, "findById", async () => category("c1", { bucket: "NEEDS" }));
        const { create } = echoWrites();

        await Transactions.create(actor, { ...createInput, bucket: "SAVINGS" } as never);

        expect(create.mock.calls[0]?.[0]).toMatchObject({ userId: USER, categoryId: "c1", bucket: "NEEDS", amount: 500n });
    });

    it("stores no bucket on income", async () => {
        patch(AccountsRepo, "findById", async () => account("a1"));
        patch(CategoriesRepo, "findById", async () => category("salary", { type: "INCOME", bucket: null }));
        const { create } = echoWrites();

        await Transactions.create(actor, { ...createInput, type: "INCOME", categoryId: "salary" } as never);

        expect(create.mock.calls[0]?.[0]).toMatchObject({ type: "INCOME", bucket: null });
    });

    it("rejects a category of the other type", async () => {
        patch(AccountsRepo, "findById", async () => account("a1"));
        patch(CategoriesRepo, "findById", async () => category("salary", { type: "INCOME" }));
        const { create } = echoWrites();

        const error = await errorOf(Transactions.create(actor, createInput as never));

        expect(error?.code).toBe("BAD_REQUEST");
        expect(error?.message).toBe("The category type must match the transaction type.");
        expect(create).not.toHaveBeenCalled();
    });

    it("rejects an archived account or an archived category", async () => {
        patch(AccountsRepo, "findById", async () => account("a1", false));
        echoWrites();
        expect((await errorOf(Transactions.create(actor, createInput as never)))?.code).toBe("BAD_REQUEST");

        patch(AccountsRepo, "findById", async () => account("a1"));
        patch(CategoriesRepo, "findById", async () => category("c1", { isActive: false }));
        expect((await errorOf(Transactions.create(actor, createInput as never)))?.code).toBe("BAD_REQUEST");
    });
});

describe("transactions: update and delete", () => {
    it("refuses to edit or delete a transaction created by a debt payment", async () => {
        patch(Repo, "findById", async () => transaction({ debtPayment: { id: "p1" } }));
        const { update } = echoWrites();
        const trash = mock(async () => "trash-1");
        patch(TrashServices, "trash", trash);

        expect((await errorOf(Transactions.update(actor, { transactionId: "t1", amount: 1 } as never)))?.code).toBe("CONFLICT");
        expect((await errorOf(Transactions.remove(actor, { transactionId: "t1" })))?.code).toBe("CONFLICT");
        expect(update).not.toHaveBeenCalled();
        expect(trash).not.toHaveBeenCalled();
    });

    it("checks the bill total against the merged amount (stored bill, new amount)", async () => {
        patch(Repo, "findById", async () => transaction({ totalBillAmount: 800n }));
        const { update } = echoWrites();

        const error = await errorOf(Transactions.update(actor, { transactionId: "t1", amount: 900 } as never));

        expect(error?.code).toBe("BAD_REQUEST");
        expect(update).not.toHaveBeenCalled();
    });

    it("keeps the stored bucket when neither the category nor the type changes", async () => {
        patch(Repo, "findById", async () => transaction({ bucket: "NEEDS" }));
        const findCategory = mock(async () => category("c1"));
        patch(CategoriesRepo, "findById", findCategory);
        const { update } = echoWrites();

        await Transactions.update(actor, { transactionId: "t1", note: "dinner" } as never);

        expect(findCategory).not.toHaveBeenCalled();
        expect(update.mock.calls[0]?.[1]).toMatchObject({ categoryId: "c1", bucket: "NEEDS", note: "dinner" });
    });

    it("is NOT_FOUND for another user's transaction", async () => {
        const findById = mock(async () => null);
        patch(Repo, "findById", findById);

        expect((await errorOf(Transactions.remove(actor, { transactionId: "t9" })))?.code).toBe("NOT_FOUND");
        expect(findById).toHaveBeenCalledWith(USER, "t9");
    });
});

describe("transactions: list", () => {
    it("filters by the session user and includes the whole 'to' day", async () => {
        const findPage = mock(async () => [[transaction()], 1, [
            { type: "INCOME", _sum: { amount: 2000n } },
            { type: "EXPENSE", _sum: { amount: 500n } },
        ]]);
        patch(Repo, "findPage", findPage);

        const result = await Transactions.list(actor, { page: 2, limit: 10, from: "2026-12-01", to: "2026-12-31" } as never);

        const [where, skip, take] = findPage.mock.calls[0] as unknown as [Record<string, unknown>, number, number];
        expect(where.userId).toBe(USER);
        expect(where.transactionAt).toEqual({ gte: new Date("2026-12-01T00:00:00.000Z"), lt: new Date("2027-01-01T00:00:00.000Z") });
        expect([skip, take]).toEqual([10, 10]);
        expect(result.totals).toEqual({ income: 2000, expense: 500, net: 1500 });
    });
});
