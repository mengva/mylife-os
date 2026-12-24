import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [{ FinanceAccountsServices: Accounts }, { FinanceAccountsRepository: Repo }, { TrashServices }, { prisma }] =
    await Promise.all([
        import("./accounts.services"),
        import("./accounts.repository"),
        import("@/server/modules/settings/trash/trash.services"),
        import("@/server/config/config.db"),
    ]);

const USER = "11111111-1111-4111-8111-111111111111";
const actor = { userId: USER, locale: "en" as const };
const TX = { tx: true };
const at = new Date("2026-12-01T00:00:00.000Z");

const account = (id: string, extra: Record<string, unknown> = {}) => ({
    id, userId: USER, name: `Account ${id}`, type: "BANK", currencyCode: "LAK", openingBalance: 1000n, note: null,
    isDefault: false, isActive: true, createdAt: at, updatedAt: at, ...extra,
});

const { patch, restore } = createPatcher();

/** No money moved unless a test says so. */
const noMovement = () => {
    patch(Repo, "sumTransactionsByAccount", async () => []);
    patch(Repo, "sumTransfersOut", async () => []);
    patch(Repo, "sumTransfersIn", async () => []);
};

beforeEach(() => {
    patch(prisma, "$transaction", async (handler: (tx: unknown) => unknown) => handler(TX));
});
afterEach(restore);

describe("accounts: balances", () => {
    it("adds income, subtracts expenses, and moves transfers between accounts", async () => {
        patch(Repo, "sumTransactionsByAccount", async () => [
            { accountId: "a1", type: "INCOME", _sum: { amount: 500n } },
            { accountId: "a1", type: "EXPENSE", _sum: { amount: 200n } },
            { accountId: "a2", type: "EXPENSE", _sum: { amount: 50n } },
        ]);
        patch(Repo, "sumTransfersOut", async () => [{ fromAccountId: "a1", _sum: { amount: 100n } }]);
        patch(Repo, "sumTransfersIn", async () => [{ toAccountId: "a2", _sum: { amount: 100n } }]);

        const movement = await Accounts.computeMovements(USER);

        expect(movement.get("a1")).toBe(500 - 200 - 100);
        expect(movement.get("a2")).toBe(-50 + 100);
    });

    it("lists each balance as opening + movement, and totals active accounts only", async () => {
        patch(Repo, "findMany", async () => [account("a1"), account("a2", { isActive: false, openingBalance: 9000n })]);
        patch(Repo, "sumTransactionsByAccount", async () => [{ accountId: "a1", type: "INCOME", _sum: { amount: 250n } }]);
        patch(Repo, "sumTransfersOut", async () => []);
        patch(Repo, "sumTransfersIn", async () => []);

        const result = await Accounts.list(actor, { includeInactive: true });

        expect(result.accounts.map((a) => [a.id, a.balance])).toEqual([["a1", 1250], ["a2", 9000]]);
        expect(result.totalBalance).toBe(1250);
    });
});

describe("accounts: ownership", () => {
    it("is NOT_FOUND when the account is not the caller's", async () => {
        const findById = mock(async () => null);
        patch(Repo, "findById", findById);

        const error = await errorOf(Accounts.requireAccount(actor, "someone-elses"));

        expect(error?.code).toBe("NOT_FOUND");
        expect(findById).toHaveBeenCalledWith(USER, "someone-elses");
    });

    it("rejects an archived account when an active one is required", async () => {
        patch(Repo, "findById", async () => account("a1", { isActive: false }));

        expect((await errorOf(Accounts.requireAccount(actor, "a1", { active: true })))?.code).toBe("BAD_REQUEST");
        expect(await Accounts.requireAccount(actor, "a1")).toMatchObject({ id: "a1" });
    });
});

describe("accounts: default account", () => {
    it("makes the first account the default one", async () => {
        patch(Repo, "countActive", async () => 0);
        const clearDefault = mock(async () => undefined);
        patch(Repo, "clearDefault", clearDefault);
        const create = mock(async (data: Record<string, unknown>) => account("a1", data));
        patch(Repo, "create", create);

        const dto = await Accounts.create(actor, { name: "Cash", type: "CASH", openingBalance: 300, currencyCode: "" } as never);

        expect(create.mock.calls[0]?.[0]).toMatchObject({ userId: USER, isDefault: true, openingBalance: 300n, currencyCode: "LAK" });
        expect(clearDefault).toHaveBeenCalledWith(USER, null, TX);
        expect(dto).toMatchObject({ isDefault: true, balance: 300 });
    });

    it("does not touch the current default when a later account is added", async () => {
        patch(Repo, "countActive", async () => 2);
        const clearDefault = mock(async () => undefined);
        patch(Repo, "clearDefault", clearDefault);
        patch(Repo, "create", async (data: Record<string, unknown>) => account("a3", data));

        const dto = await Accounts.create(actor, { name: "Wallet", type: "E_WALLET", openingBalance: 0 } as never);

        expect(dto.isDefault).toBe(false);
        expect(clearDefault).not.toHaveBeenCalled();
    });

    it("archiving the default account hands the default to the oldest active account", async () => {
        noMovement();
        patch(Repo, "findById", async () => account("a1", { isDefault: true }));
        patch(Repo, "findOldestActive", async () => account("a2"));
        // Typed with the transaction client the service passes as the third argument.
        const update = mock<(id: string, data: Record<string, unknown>, tx?: unknown) => Promise<ReturnType<typeof account>>>(
            async (id, data) => account(id, data)
        );
        patch(Repo, "update", update);

        const dto = await Accounts.update(actor, { accountId: "a1", isActive: false, isDefault: true } as never);

        // An archived account cannot stay the default, even if the client asks for it
        expect(update.mock.calls[0]).toEqual(["a1", expect.objectContaining({ isActive: false, isDefault: false }), TX]);
        expect(update.mock.calls[1]).toEqual(["a2", { isDefault: true }, TX]);
        expect(dto.isDefault).toBe(false);
    });
});

describe("accounts: delete", () => {
    it("refuses to delete an account that has transactions, transfers or debt payments", async () => {
        patch(Repo, "findById", async () => account("a1"));
        patch(Repo, "countReferences", async () => 3);
        const trash = mock(async () => "trash-1");
        patch(TrashServices, "moveToTrash", trash);

        const error = await errorOf(Accounts.remove(actor, { accountId: "a1" }));

        expect(error?.code).toBe("CONFLICT");
        expect(trash).not.toHaveBeenCalled();
    });

    it("moves an unused account to the trash and passes the default on", async () => {
        patch(Repo, "findById", async () => account("a1", { isDefault: true }));
        patch(Repo, "countReferences", async () => 0);
        const trash = mock(async () => "trash-1");
        patch(TrashServices, "moveToTrash", trash);
        patch(Repo, "findOldestActive", async () => account("a2"));
        const update = mock(async () => account("a2"));
        patch(Repo, "update", update);

        expect(await Accounts.remove(actor, { accountId: "a1" })).toEqual({ id: "a1", trashItemId: "trash-1" });
        expect(trash).toHaveBeenCalledWith(TX, USER, "account", "a1");
        expect(update).toHaveBeenCalledWith("a2", { isDefault: true }, TX);
    });
});

describe("accounts: transfers", () => {
    const transferInput = { fromAccountId: "a1", toAccountId: "a2", amount: 700, note: " ", transferredAt: "2026-12-10" };

    it("needs both accounts to be the caller's and active", async () => {
        patch(Repo, "findById", async (_user: string, id: string) => (id === "a2" ? account("a2", { isActive: false }) : account(id)));
        const createTransfer = mock(async () => ({}));
        patch(Repo, "createTransfer", createTransfer);

        const error = await errorOf(Accounts.createTransfer(actor, transferInput));

        expect(error?.code).toBe("BAD_REQUEST");
        expect(createTransfer).not.toHaveBeenCalled();
    });

    it("saves the transfer for the caller at noon UTC with a blank note as null", async () => {
        patch(Repo, "findById", async (_user: string, id: string) => account(id));
        const createTransfer = mock(async (data: Record<string, unknown>) => ({
            id: "t1", ...data, fromAccount: { name: "A1" }, toAccount: { name: "A2" },
        }));
        patch(Repo, "createTransfer", createTransfer);

        const dto = await Accounts.createTransfer(actor, transferInput);

        expect(createTransfer.mock.calls[0]?.[0]).toEqual({
            userId: USER, fromAccountId: "a1", toAccountId: "a2", amount: 700n, note: null,
            transferredAt: new Date("2026-12-10T12:00:00.000Z"),
        });
        expect(dto).toMatchObject({ amount: 700, transferredAt: "2026-12-10", fromAccountName: "A1" });
    });

    it("is NOT_FOUND when deleting a transfer of another user", async () => {
        patch(Repo, "findTransferById", async () => null);
        const trash = mock(async () => "trash-1");
        patch(TrashServices, "trash", trash);

        expect((await errorOf(Accounts.removeTransfer(actor, { transferId: "t9" })))?.code).toBe("NOT_FOUND");
        expect(trash).not.toHaveBeenCalled();
    });
});
