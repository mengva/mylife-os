import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf, money } from "@/server/utils/util.testHelpers";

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
    { prisma },
] = await Promise.all([
    import("./transactions.services"),
    import("./transactions.repository"),
    import("../accounts/accounts.repository"),
    import("../categories/categories.repository"),
    import("@/server/modules/settings/trash/trash.services"),
    import("@/server/config/config.db"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const actor = { userId: USER, locale: "en" as const };
const at = new Date("2026-12-01T00:00:00.000Z");

const account = (id: string, isActive = true, currencyCode = "LAK") => ({
    id, userId: USER, name: id, isActive, currencyCode, openingBalance: money(0),
});
const category = (id: string, extra: Record<string, unknown> = {}) => ({
    id, userId: USER, name: id, type: "EXPENSE", bucket: "WANTS", isActive: true, icon: null, color: null,
    _count: { transactions: 0 }, createdAt: at, ...extra,
});
const transaction = (extra: Record<string, unknown> = {}) => ({
    id: "t1", userId: USER, accountId: "a1", account: { name: "a1", currencyCode: "LAK" }, categoryId: "c1", category: { name: "c1", icon: null, color: null },
    type: "EXPENSE", bucket: "WANTS", amount: money(500), note: null, totalBillAmount: null, sharedWith: null, isSettled: true,
    transactionAt: at, debtPayment: null, savingsContribution: null, _count: { attachments: 0 }, createdAt: at, ...extra,
});

const { patch, restore } = createPatcher();
afterEach(restore);

/** Repo.create / update echo what they were given back as a full row. */
const echoWrites = () => {
    const create = mock(async (data: Record<string, unknown>) => transaction({ ...data, category: null }));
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

        expect(create.mock.calls[0]?.[0]).toMatchObject({ userId: USER, categoryId: "c1", bucket: "NEEDS", amount: money(500) });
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

    it("refuses to edit or delete a transaction created by a savings contribution", async () => {
        patch(Repo, "findById", async () => transaction({ savingsContribution: { id: "s1" } }));
        const { update } = echoWrites();
        const trash = mock(async () => "trash-1");
        patch(TrashServices, "trash", trash);
        const lo = { ...actor, locale: "lo" as const };

        expect(await errorOf(Transactions.update(actor, { transactionId: "t1", amount: 1 } as never))).toMatchObject({
            code: "CONFLICT", message: expect.stringContaining("Delete the contribution from Savings"),
        });
        expect(await errorOf(Transactions.remove(lo, { transactionId: "t1" }))).toMatchObject({ code: "CONFLICT", message: expect.stringContaining("ເງິນອອມ") });
        expect(update).not.toHaveBeenCalled();
        expect(trash).not.toHaveBeenCalled();
    });

    it("checks the bill total against the merged amount (stored bill, new amount)", async () => {
        patch(Repo, "findById", async () => transaction({ totalBillAmount: money(800) }));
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

describe("transactions: currency of the account", () => {
    const currencies: Record<string, string> = { lak1: "LAK", lak2: "LAK", usd: "USD" };
    const setUp = (current: Record<string, unknown> = {}) => {
        patch(AccountsRepo, "findById", async (_user: string, id: string) => account(id, true, currencies[id]));
        patch(CategoriesRepo, "findById", async () => category("c1"));
        patch(Repo, "findById", async () => transaction({ accountId: "lak1", ...current }));
        return echoWrites();
    };

    it("saves and reads back 10.50 dollars", async () => {
        const { create } = setUp();
        create.mockImplementation(async (data) => transaction({ ...data, account: { name: "Dollars", currencyCode: "USD" } }));

        const dto = await Transactions.create(actor, { ...createInput, accountId: "usd", amount: 10.5, totalBillAmount: 21.07 } as never);

        expect(create.mock.calls[0]?.[0]).toMatchObject({ amount: money("10.50"), totalBillAmount: money("21.07") });
        expect(dto).toMatchObject({ amount: 10.5, totalBillAmount: 21.07, currencyCode: "USD" });
    });

    it("refuses cents in kip, for the amount and for the shared bill", async () => {
        const { create, update } = setUp();
        const kip = { ...createInput, accountId: "lak1" };
        for (const input of [{ ...kip, amount: 10.5 }, { ...kip, amount: 10, totalBillAmount: 20.5 }]) {
            expect(await errorOf(Transactions.create(actor, input as never)))
                .toMatchObject({ code: "BAD_REQUEST", message: "Amounts in LAK cannot have decimals" });
        }
        expect((await errorOf(Transactions.update({ ...actor, locale: "lo" }, { transactionId: "t1", amount: 10.5 } as never)))?.message)
            .toBe("ຈຳນວນເງິນ LAK ໃສ່ເລກທົດສະນິຍົມບໍ່ໄດ້");
        expect(create).not.toHaveBeenCalled();
        expect(update).not.toHaveBeenCalled();
    });

    it("needs the amount again when it moves to an account in another currency", async () => {
        const { update } = setUp();
        const move = (extra: Record<string, unknown>) =>
            Transactions.update(actor, { transactionId: "t1", accountId: "usd", ...extra } as never);

        const error = await errorOf(move({}));
        expect(error?.code).toBe("BAD_REQUEST");
        expect(error?.message).toContain("Enter the amounts again");
        expect(update).not.toHaveBeenCalled();

        await move({ amount: 0.25 });
        expect(update.mock.calls[0]?.[1]).toMatchObject({ accountId: "usd", amount: money("0.25") });
    });

    it("needs the shared bill again too", async () => {
        const { update } = setUp({ totalBillAmount: money(800) });
        const move = (extra: Record<string, unknown>) =>
            errorOf(Transactions.update(actor, { transactionId: "t1", accountId: "usd", amount: 1.5, ...extra } as never));

        expect((await move({}))?.message).toContain("Enter the amounts again");
        expect(await move({ totalBillAmount: 3.25 })).toBeNull();
        expect(await move({ totalBillAmount: null })).toBeNull();
        expect(update).toHaveBeenCalledTimes(2);
    });

    it("still changes an old transaction in an archived account, but moves none there", async () => {
        patch(AccountsRepo, "findById", async (_user: string, id: string) => account(id, false));
        patch(Repo, "findById", async () => transaction());
        const { update } = echoWrites();

        await Transactions.update(actor, { transactionId: "t1", accountId: "a1", amount: 700, note: "Corrected" } as never);
        expect(update.mock.calls[0]![1]).toMatchObject({ note: "Corrected", amount: money(700) });

        expect((await errorOf(Transactions.update(actor, { transactionId: "t1", accountId: "a2" } as never)))?.code).toBe("BAD_REQUEST");
        expect(update).toHaveBeenCalledTimes(1);
    });

    it("moves to an account in the same currency without the amount", async () => {
        const { update } = setUp();
        await Transactions.update(actor, { transactionId: "t1", accountId: "lak2" } as never);
        expect(update.mock.calls[0]?.[1]).toMatchObject({ accountId: "lak2", amount: undefined });
    });
});

describe("transactions: list", () => {
    it("filters by the session user and includes the whole 'to' day", async () => {
        const findPage = mock(async () => [[transaction()], 1, [
            { accountId: "lak1", type: "INCOME", _sum: { amount: money(2000) } },
            { accountId: "lak1", type: "EXPENSE", _sum: { amount: money(500) } },
        ]]);
        patch(Repo, "findPage", findPage);
        const findAccountCurrencies = mock(async () => [{ id: "lak1", currencyCode: "LAK" }]);
        patch(Repo, "findAccountCurrencies", findAccountCurrencies);

        const result = await Transactions.list(actor, { page: 2, limit: 10, from: "2026-12-01", to: "2026-12-31" } as never);

        const [where, skip, take] = findPage.mock.calls[0] as unknown as [Record<string, unknown>, number, number];
        expect(where.userId).toBe(USER);
        expect(where.transactionAt).toEqual({ gte: new Date("2026-12-01T00:00:00.000Z"), lt: new Date("2027-01-01T00:00:00.000Z") });
        expect([skip, take]).toEqual([10, 10]);
        expect(result.totals).toEqual([{ currencyCode: "LAK", income: 2000, expense: 500, net: 1500 }]);
        expect(findAccountCurrencies).toHaveBeenCalledWith(USER);
    });

    it("totals each currency on its own, adding the accounts that share one", async () => {
        patch(Repo, "findPage", async () => [[], 5, [
            { accountId: "usd1", type: "EXPENSE", _sum: { amount: money("0.10") } },
            { accountId: "usd2", type: "EXPENSE", _sum: { amount: money("0.20") } },
            { accountId: "usd2", type: "INCOME", _sum: { amount: money(1) } },
            { accountId: "lak1", type: "INCOME", _sum: { amount: money(500_000) } },
        ]]);
        patch(Repo, "findAccountCurrencies", async () => [
            { id: "usd1", currencyCode: "USD" }, { id: "usd2", currencyCode: "USD" }, { id: "lak1", currencyCode: "LAK" }, { id: "thb1", currencyCode: "THB" },
        ]);

        const { totals } = await Transactions.list(actor, { page: 1, limit: 10 } as never);

        expect(totals).toEqual([
            { currencyCode: "LAK", income: 500_000, expense: 0, net: 500_000 },
            { currencyCode: "USD", income: 1, expense: 0.3, net: 0.7 },
        ]);
    });

    it("has no totals when nothing matches", async () => {
        patch(Repo, "findPage", async () => [[], 0, []]);
        patch(Repo, "findAccountCurrencies", async () => [{ id: "lak1", currencyCode: "LAK" }]);
        expect((await Transactions.list(actor, { page: 1, limit: 10 } as never)).totals).toEqual([]);
    });
});

describe("transactions: one page", () => {
    it("counts and adds up everything that was found, not only the page", async () => {
        const calls: Record<string, Record<string, unknown>> = {};
        for (const method of ["findMany", "count", "groupBy"]) {
            patch(prisma.transaction, method, async (args: Record<string, unknown>) => void (calls[method] = args));
        }
        const where = { userId: USER, type: "EXPENSE" as const };

        await Repo.findPage(where, 20, 10);

        expect(calls.findMany).toMatchObject({ where, skip: 20, take: 10 });
        expect(calls.count).toEqual({ where });
        expect(calls.groupBy).toEqual({ by: ["accountId", "type"], where, _sum: { amount: true } });
    });
});
