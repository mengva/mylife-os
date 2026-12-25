import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf, money } from "@/server/utils/util.testHelpers";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [{ FinanceAccountsServices: Accounts }, { FinanceAccountsRepository: Repo }, { TrashServices }, { PreferencesRepository }, { prisma }] =
    await Promise.all([
        import("./accounts.services"),
        import("./accounts.repository"),
        import("@/server/modules/settings/trash/trash.services"),
        import("@/server/modules/settings/preferences/preferences.repository"),
        import("@/server/config/config.db"),
    ]);

const { getFinanceAccountsValidation } = await import("@workspace/shared/schema/finance");

const USER = "11111111-1111-4111-8111-111111111111";
const actor = { userId: USER, locale: "en" as const };
const TX = { tx: true };
const at = new Date("2026-12-01T00:00:00.000Z");

const account = (id: string, extra: Record<string, unknown> = {}) => ({
    id, userId: USER, name: `Account ${id}`, type: "BANK", currencyCode: "LAK", openingBalance: money(1000), note: null,
    channelCode: null, channelName: null, accountNumber: null,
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
            { accountId: "a1", type: "INCOME", _sum: { amount: money(500) } },
            { accountId: "a1", type: "EXPENSE", _sum: { amount: money(200) } },
            { accountId: "a2", type: "EXPENSE", _sum: { amount: money(50) } },
        ]);
        patch(Repo, "sumTransfersOut", async () => [{ fromAccountId: "a1", _sum: { amount: money(100) } }]);
        patch(Repo, "sumTransfersIn", async () => [{ toAccountId: "a2", _sum: { amount: money(100) } }]);

        const movement = await Accounts.computeMovements(USER);

        expect(movement.get("a1")).toBe(500 - 200 - 100);
        expect(movement.get("a2")).toBe(-50 + 100);
    });

    it("lists each balance as opening + movement, and totals active accounts only", async () => {
        patch(Repo, "findMany", async () => [account("a1"), account("a2", { isActive: false, openingBalance: money(9000) })]);
        patch(Repo, "sumTransactionsByAccount", async () => [{ accountId: "a1", type: "INCOME", _sum: { amount: money(250) } }]);
        patch(Repo, "sumTransfersOut", async () => []);
        patch(Repo, "sumTransfersIn", async () => []);

        const result = await Accounts.list(actor, { includeInactive: true });

        expect(result.accounts.map((a) => [a.id, a.balance])).toEqual([["a1", 1250], ["a2", 9000]]);
        expect(result.totals).toEqual([{ currencyCode: "LAK", balance: 1250 }]);
    });

    it("totals each currency on its own, kip first, without floating-point noise", async () => {
        patch(Repo, "findMany", async () => [
            account("a1", { currencyCode: "EUR", openingBalance: money(7) }),
            account("a2", { currencyCode: "USD", openingBalance: money("0.10") }),
            account("a3", { currencyCode: "USD", openingBalance: money("0.20") }),
            account("a4", { currencyCode: "THB", openingBalance: money(500), isActive: false }),
            account("a5"),
        ]);
        noMovement();

        const { totals } = await Accounts.list(actor, { includeInactive: true });

        expect(totals).toEqual([
            { currencyCode: "LAK", balance: 1000 },
            { currencyCode: "USD", balance: 0.3 },
            { currencyCode: "EUR", balance: 7 },
        ]);
    });
});

describe("accounts: the currency of totals and charts", () => {
    const setUp = (saved: string | null, used: string[] = []) => {
        const findByUserId = mock(async () => (saved ? { currencyCode: saved } : null));
        const findCurrencies = mock(async () => used);
        patch(PreferencesRepository, "findByUserId", findByUserId);
        patch(Repo, "findCurrencies", findCurrencies);
        return { findByUserId, findCurrencies };
    };

    it("is the chosen one, whatever the preferences say", async () => {
        setUp("THB");
        expect((await Accounts.chooseCurrency(USER, "USD")).currencyCode).toBe("USD");
    });

    it("is the one in the caller's preferences when nothing is chosen", async () => {
        const { findByUserId, findCurrencies } = setUp("THB");
        expect((await Accounts.chooseCurrency(USER, undefined)).currencyCode).toBe("THB");
        expect((findByUserId.mock.calls[0] as unknown[])[0]).toBe(USER);
        expect((findCurrencies.mock.calls[0] as unknown[])[0]).toBe(USER);
    });

    it("is kip without saved preferences, or when the saved currency is not offered any more", async () => {
        for (const saved of [null, "EUR"]) {
            setUp(saved);
            expect((await Accounts.chooseCurrency(USER, undefined)).currencyCode).toBe("LAK");
        }
    });

    it("can be switched to every offered currency, and to those of older accounts", async () => {
        setUp(null, ["EUR", "LAK", "USD"]);
        expect((await Accounts.chooseCurrency(USER, undefined)).currencies).toEqual(["LAK", "THB", "USD", "EUR"]);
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

        expect(create.mock.calls[0]?.[0]).toMatchObject({ userId: USER, isDefault: true, openingBalance: money(300), currencyCode: "LAK" });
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

describe("accounts: currency", () => {
    const createWith = async (input: Record<string, unknown>, locale: "en" | "lo" = "en") => {
        patch(Repo, "countActive", async () => 1);
        const create = mock(async (data: Record<string, unknown>) => account("a1", data));
        patch(Repo, "create", create);
        let dto: unknown = null;
        const error = await errorOf(
            Accounts.create({ ...actor, locale }, { name: "A", type: "CASH", ...input } as never).then((value) => (dto = value))
        );
        return { error, dto, saved: create.mock.calls[0]?.[0] };
    };
    const updateWith = async (current: Record<string, unknown>, input: Record<string, unknown>, references = 0) => {
        noMovement();
        patch(Repo, "findById", async () => account("a1", current));
        const countReferences = mock(async () => references);
        patch(Repo, "countReferences", countReferences);
        const update = mock(async (_id: string, data: Record<string, unknown>) => account("a1", { ...current, ...data }));
        patch(Repo, "update", update);
        const error = await errorOf(Accounts.update(actor, { accountId: "a1", ...input } as never));
        return { error, saved: update.mock.calls[0]?.[1], countReferences };
    };

    it("saves and reads back 10.50 dollars", async () => {
        const { dto, saved } = await createWith({ currencyCode: "USD", openingBalance: 10.5 });
        expect(saved).toMatchObject({ currencyCode: "USD", openingBalance: money("10.50") });
        expect(dto).toMatchObject({ currencyCode: "USD", openingBalance: 10.5, balance: 10.5 });
    });

    it("refuses cents in kip, on create and on update", async () => {
        const created = await createWith({ currencyCode: "LAK", openingBalance: 10.5 }, "lo");
        expect(created.error).toMatchObject({ code: "BAD_REQUEST", message: "ຈຳນວນເງິນ LAK ໃສ່ເລກທົດສະນິຍົມບໍ່ໄດ້" });
        expect(created.saved).toBeUndefined();

        const updated = await updateWith({}, { openingBalance: 10.5 });
        expect(updated.error?.message).toBe("Amounts in LAK cannot have decimals");
        expect(updated.saved).toBeUndefined();
    });

    it("refuses to turn an account with cents into kip while the amount is not entered again", async () => {
        const usd = { currencyCode: "USD", openingBalance: money("10.50") };
        expect((await updateWith(usd, { currencyCode: "LAK" })).error?.message).toBe("Amounts in LAK cannot have decimals");
        expect((await updateWith(usd, { currencyCode: "LAK", openingBalance: 225_000 })).saved)
            .toMatchObject({ currencyCode: "LAK", openingBalance: money(225_000) });
    });

    it("changes the currency only while the account has no entries", async () => {
        const locked = await updateWith({}, { currencyCode: "USD" }, 1);
        expect(locked.error?.code).toBe("CONFLICT");
        expect(locked.error?.message).toContain("its currency cannot change");
        expect(locked.saved).toBeUndefined();
        expect(locked.countReferences).toHaveBeenCalledWith("a1", TX);

        expect((await updateWith({}, { currencyCode: "USD" }, 0)).saved).toMatchObject({ currencyCode: "USD" });
    });

    it("lets an account with entries be saved with its own currency", async () => {
        const { error, countReferences } = await updateWith({}, { name: "New name", currencyCode: "LAK" }, 5);
        expect(error).toBeNull();
        expect(countReferences).not.toHaveBeenCalled();
    });

    it("keeps an older currency that is no longer offered, but nothing changes to one", async () => {
        expect((await updateWith({ currencyCode: "EUR" }, { name: "Trip", currencyCode: "EUR", openingBalance: 5.25 })).error).toBeNull();
        expect((await updateWith({}, { currencyCode: "EUR" })).error)
            .toMatchObject({ code: "BAD_REQUEST", message: "Choose one of these currencies: LAK, THB, USD" });
    });

    it("adds up cents exactly", async () => {
        patch(Repo, "findMany", async () => [account("a1", { currencyCode: "USD", openingBalance: money("0.10") })]);
        patch(Repo, "sumTransactionsByAccount", async () => [{ accountId: "a1", type: "INCOME", _sum: { amount: money("0.20") } }]);
        patch(Repo, "sumTransfersOut", async () => []);
        patch(Repo, "sumTransfersIn", async () => []);
        expect((await Accounts.list(actor, {})).accounts[0]?.balance).toBe(0.3);
    });
});

describe("shared account schema: currency", () => {
    const base = { name: "A", type: "CASH", currencyCode: "LAK", openingBalance: 0 };
    const issues = (
        schema: "zodValidationCreateAccount" | "zodValidationEditAccountForm",
        input: Record<string, unknown>,
        locale: "en" | "lo" = "en"
    ) => {
        const result = getFinanceAccountsValidation(locale)[schema].safeParse({ ...base, ...input });
        return result.success ? [] : result.error.issues.map((issue) => [issue.path[0], issue.message]);
    };

    it("offers kip, baht and dollar only for a new account", () => {
        for (const currencyCode of ["LAK", "THB", "USD"]) expect(issues("zodValidationCreateAccount", { currencyCode })).toEqual([]);
        expect(issues("zodValidationCreateAccount", { currencyCode: "EUR" }))
            .toEqual([["currencyCode", "Choose one of these currencies: LAK, THB, USD"]]);
        expect(issues("zodValidationCreateAccount", { currencyCode: "EUR" }, "lo"))
            .toEqual([["currencyCode", "ກະລຸນາເລືອກສະກຸນເງິນໃດໜຶ່ງນີ້: LAK, THB, USD"]]);
    });

    it("lets the edit form keep an older currency", () => {
        expect(issues("zodValidationEditAccountForm", { currencyCode: "EUR", openingBalance: 5.25 })).toEqual([]);
        expect(issues("zodValidationEditAccountForm", { currencyCode: "euro" })[0]?.[0]).toBe("currencyCode");
    });

    it("allows 2 decimals for baht and dollar, none for kip, and at most 10,000,000,000,000", () => {
        const opening = (currencyCode: string, openingBalance: number, locale: "en" | "lo" = "en") =>
            issues("zodValidationCreateAccount", { currencyCode, openingBalance }, locale)[0]?.[1] ?? null;
        expect(opening("USD", 10.55)).toBeNull();
        expect(opening("THB", -0.07)).toBeNull();
        expect(opening("USD", 10.555)).toBe("Opening balance can have at most 2 decimals");
        expect(opening("LAK", 10.5)).toBe("Amounts in LAK cannot have decimals");
        expect(opening("LAK", 10.5, "lo")).toBe("ຈຳນວນເງິນ LAK ໃສ່ເລກທົດສະນິຍົມບໍ່ໄດ້");
        expect(opening("USD", 10_000_000_000_000)).toBeNull();
        expect(opening("USD", 10_000_000_000_000.01)).toContain("too large");
    });
});

describe("accounts: bank or e-wallet", () => {
    const createWith = async (input: Record<string, unknown>) => {
        patch(Repo, "countActive", async () => 1);
        const create = mock(async (data: Record<string, unknown>) => account("a1", data));
        patch(Repo, "create", create);
        const dto = await Accounts.create(actor, { name: "A", currencyCode: "LAK", openingBalance: 0, ...input } as never);
        return { dto, saved: create.mock.calls[0]?.[0] };
    };
    const updateWith = async (current: Record<string, unknown>, input: Record<string, unknown>) => {
        noMovement();
        patch(Repo, "findById", async () => account("a1", current));
        patch(Repo, "clearDefault", async () => undefined);
        const update = mock(async (_id: string, data: Record<string, unknown>) => account("a1", { ...current, ...data }));
        patch(Repo, "update", update);
        const error = await errorOf(Accounts.update(actor, { accountId: "a1", ...input } as never));
        return { error, saved: update.mock.calls[0]?.[1] };
    };

    it("saves the bank and the account number, with leading zeros", async () => {
        const { dto, saved } = await createWith({ type: "BANK", channelCode: "BCEL_ONE", channelName: "ignored", accountNumber: "0101234567" });
        expect(saved).toMatchObject({ channelCode: "BCEL_ONE", channelName: null, accountNumber: "0101234567" });
        expect(dto).toMatchObject({ channelCode: "BCEL_ONE", channelName: null, accountNumber: "0101234567" });
    });

    it("keeps the written name only for another bank, and nothing for cash", async () => {
        expect((await createWith({ type: "BANK", channelCode: "OTHER", channelName: " My bank ", accountNumber: "" })).saved)
            .toMatchObject({ channelCode: "OTHER", channelName: "My bank", accountNumber: null });
        expect((await createWith({ type: "CASH", channelCode: "JDB", accountNumber: "12345" })).saved)
            .toMatchObject({ channelCode: null, channelName: null, accountNumber: null });
    });

    it("lets an older bank account without a channel change other things", async () => {
        const { error, saved } = await updateWith({}, { isActive: true, isDefault: true });
        expect(error).toBeNull();
        expect(saved).not.toHaveProperty("channelCode");
    });

    it("checks a partial update against the saved account", async () => {
        const bank = { channelCode: "JDB", accountNumber: "12345678" };
        expect((await updateWith({}, { accountNumber: "12345678" })).error?.code).toBe("BAD_REQUEST");
        expect((await updateWith(bank, { channelCode: "OTHER" })).error?.code).toBe("BAD_REQUEST");
        expect((await updateWith(bank, { channelCode: "STBANK" })).saved).toMatchObject({ channelCode: "STBANK", accountNumber: "12345678" });
        expect((await updateWith(bank, { type: "CASH" })).saved).toMatchObject({ channelCode: null, accountNumber: null });
    });
});

describe("shared account schema: bank or e-wallet", () => {
    const base = { name: "A", currencyCode: "LAK", openingBalance: 0 };
    const issue = (input: Record<string, unknown>, locale: "en" | "lo" = "en") => {
        const result = getFinanceAccountsValidation(locale).zodValidationCreateAccount.safeParse({ ...base, ...input });
        return result.success ? null : [result.error.issues[0]?.path[0], result.error.issues[0]?.message];
    };

    it("needs a channel for a bank or e-wallet only", () => {
        expect(issue({ type: "BANK", channelCode: "" })).toEqual(["channelCode", "Choose the bank or e-wallet"]);
        expect(issue({ type: "E_WALLET" }, "lo")).toEqual(["channelCode", "ກະລຸນາເລືອກທະນາຄານ ຫຼື ກະເປົາເງິນ"]);
        for (const type of ["CASH", "SAVINGS", "OTHER"]) expect(issue({ type, channelCode: "" })).toBeNull();
        expect(issue({ type: "BANK", channelCode: "NOT_A_BANK" })?.[0]).toBe("channelCode");
    });

    it("needs a name for another bank", () => {
        expect(issue({ type: "BANK", channelCode: "OTHER", channelName: " " })?.[0]).toBe("channelName");
        expect(issue({ type: "BANK", channelCode: "OTHER", channelName: "My bank" })).toBeNull();
    });

    it("removes spaces and dashes from the account number, and refuses letters and wrong lengths", () => {
        const { zodValidationCreateAccount } = getFinanceAccountsValidation();
        expect(zodValidationCreateAccount.parse({ ...base, type: "BANK", channelCode: "JDB", accountNumber: " 010-12 34 567 " }).accountNumber)
            .toBe("0101234567");
        for (const accountNumber of ["12a45", "1234", "1".repeat(31)]) {
            expect(issue({ type: "BANK", channelCode: "JDB", accountNumber })?.[0]).toBe("accountNumber");
        }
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
            id: "t1", ...data, fromAccount: { name: "A1", currencyCode: "LAK" }, toAccount: { name: "A2", currencyCode: "LAK" },
        }));
        patch(Repo, "createTransfer", createTransfer);

        const dto = await Accounts.createTransfer(actor, transferInput);

        expect(createTransfer.mock.calls[0]?.[0]).toEqual({
            userId: USER, fromAccountId: "a1", toAccountId: "a2", amount: money(700), toAmount: null, note: null,
            transferredAt: new Date("2026-12-10T12:00:00.000Z"),
        });
        expect(dto).toMatchObject({ amount: 700, transferredAt: "2026-12-10", fromAccountName: "A1" });
    });

    /** Accounts "usd", "usd2", "thb" and "lak"; saved transfers are kept and summed like the database does. */
    const currencyAccounts = () => {
        const currencyOf = (id: string) => (id.startsWith("usd") ? "USD" : id.toUpperCase());
        const row = (id: string) => account(id, { currencyCode: currencyOf(id), openingBalance: money(1000) });
        patch(Repo, "findById", async (_user: string, id: string) => row(id));
        patch(Repo, "findMany", async () => ["usd", "usd2", "thb", "lak"].map(row));
        patch(Repo, "sumTransactionsByAccount", async () => []);
        type Money = ReturnType<typeof money>;
        const saved: { fromAccountId: string; toAccountId: string; amount: Money; toAmount: Money | null }[] = [];
        patch(prisma, "transfer", {
            create: async ({ data }: { data: (typeof saved)[number] }) => {
                saved.push(data);
                const side = (id: string) => ({ name: id, currencyCode: currencyOf(id) });
                return { id: "t1", ...data, fromAccount: side(data.fromAccountId), toAccount: side(data.toAccountId) };
            },
            groupBy: async ({ by, where, _sum }: { by: ["fromAccountId" | "toAccountId"]; where: { userId: string; toAmount?: unknown }; _sum: object }) => {
                expect(where.userId).toBe(USER);
                const field = Object.keys(_sum)[0] as "amount" | "toAmount";
                const rows = saved.filter((t) => !("toAmount" in where) || (where.toAmount === null) === (t.toAmount === null));
                return [...new Set(rows.map((t) => t[by[0]]))].map((id) => ({
                    [by[0]]: id,
                    _sum: { [field]: rows.filter((t) => t[by[0]] === id).reduce((sum, t) => sum.plus(t[field] ?? 0), money(0)) },
                }));
            },
        });
        const send = (fromAccountId: string, toAccountId: string, amount: number, toAmount?: number, locale: "en" | "lo" = "en") =>
            Accounts.createTransfer({ ...actor, locale }, { ...transferInput, fromAccountId, toAccountId, amount, toAmount });
        const balances = async () =>
            Object.fromEntries((await Accounts.list(actor, {})).accounts.map((a) => [a.id, a.balance]));
        return { saved, send, balances };
    };

    it("sends 100 dollars and receives 2,150,000 kip: each account moves in its own currency", async () => {
        const { saved, send, balances } = currencyAccounts();

        const dto = await send("usd", "lak", 100, 2_150_000);

        expect(dto).toMatchObject({ amount: 100, fromCurrencyCode: "USD", toAmount: 2_150_000, toCurrencyCode: "LAK" });
        expect(saved[0]).toMatchObject({ amount: money(100), toAmount: money(2_150_000) });
        expect(await balances()).toEqual({ usd: 900, usd2: 1000, thb: 1000, lak: 2_151_000 });
    });

    it("adds transfers of one currency and of two currencies into the same account", async () => {
        const { send, balances } = currencyAccounts();
        await send("lak", "usd", 1000, 0.05);
        await send("usd2", "usd", 10.5);
        expect(await balances()).toEqual({ usd: 1010.55, usd2: 989.5, thb: 1000, lak: 0 });
    });

    it("refuses a transfer between two currencies without the amount received, in the caller's language", async () => {
        const { saved, send } = currencyAccounts();
        expect(await errorOf(send("usd", "lak", 100))).toMatchObject({
            code: "BAD_REQUEST", message: "The two accounts use different currencies. Enter the amount received too",
        });
        expect((await errorOf(send("usd", "lak", 100, undefined, "lo")))?.message).toContain("ກະລຸນາໃສ່ຈຳນວນເງິນທີ່ໄດ້ຮັບນຳ");
        expect(saved).toEqual([]);
    });

    it("checks the cents of each side against its own currency", async () => {
        const { saved, send } = currencyAccounts();
        expect((await errorOf(send("lak", "usd", 10.5, 1)))?.message).toBe("Amounts in LAK cannot have decimals");
        expect((await errorOf(send("usd", "lak", 10.5, 225_000.5)))?.message).toBe("Amounts in LAK cannot have decimals");
        expect(saved).toEqual([]);
        expect(await send("usd", "lak", 10.5, 225_000)).toMatchObject({ amount: 10.5, toAmount: 225_000 });
        expect(await send("usd", "thb", 10.5, 341.25)).toMatchObject({ amount: 10.5, toAmount: 341.25 });
    });

    it("keeps one amount between accounts of one currency, and refuses two different ones", async () => {
        const { saved, send } = currencyAccounts();
        expect(await send("usd", "usd2", 10.5)).toMatchObject({ amount: 10.5, toAmount: null });
        expect(await send("usd", "usd2", 10, 10)).toMatchObject({ amount: 10, toAmount: null });
        expect(await errorOf(send("usd", "usd2", 10, 9))).toMatchObject({
            code: "BAD_REQUEST", message: "Both sides use the same currency, so the two amounts must be the same",
        });
        expect(saved).toHaveLength(2);
    });

    it("is NOT_FOUND when deleting a transfer of another user", async () => {
        patch(Repo, "findTransferById", async () => null);
        const trash = mock(async () => "trash-1");
        patch(TrashServices, "trash", trash);

        expect((await errorOf(Accounts.removeTransfer(actor, { transferId: "t9" })))?.code).toBe("NOT_FOUND");
        expect(trash).not.toHaveBeenCalled();
    });
});
