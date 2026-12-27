import { afterEach, beforeEach, describe, expect, it, mock, setSystemTime } from "bun:test";
import { createPatcher, errorOf, money } from "@/server/utils/util.testHelpers";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [
    { FinanceDebtsServices: Debts },
    { FinanceDebtsRepository: Repo },
    { FinanceAccountsRepository: AccountsRepo },
    { TrashServices },
    { prisma },
    { FinanceContactsRepository: ContactsRepo },
    { toContactPhotoUrl },
] =
    await Promise.all([
        import("./debts.services"),
        import("./debts.repository"),
        import("../accounts/accounts.repository"),
        import("@/server/modules/settings/trash/trash.services"),
        import("@/server/config/config.db"),
        import("../contacts/contacts.repository"),
        import("@/server/modules/media/media.contactPhotoLink"),
    ]);

const { getFinanceDebtsValidation } = await import("@workspace/shared/schema/finance");

const USER = "11111111-1111-4111-8111-111111111111";
const PHOTO = "66666666-6666-4666-8666-666666666666";
const actor = (locale: "en" | "lo" = "en") => ({ userId: USER, locale });
const TX = { tx: true };
const at = new Date("2026-12-01T00:00:00.000Z");

const debt = (extra: Record<string, unknown> = {}) => ({
    id: "d1", userId: USER, direction: "MONEY_I_OWE", personName: "Noy", title: null, description: null, currencyCode: "LAK",
    principalAmount: money(1000), dueDate: null, status: "ACTIVE", _count: { payments: 0 }, createdAt: at, ...extra,
});
const paymentInput = { debtId: "d1", accountId: "a1", amount: 400, paidAt: "2026-12-10" };

const { patch, restore } = createPatcher();

/** Records every write of a payment; the account is the caller's, active and in `currencyCode`. */
const paymentWrites = (currencyCode = "LAK") => {
    patch(AccountsRepo, "findById", async () => ({ id: "a1", isActive: true, currencyCode }));
    const createTransaction = mock(async (data: Record<string, unknown>) => ({ id: "t1", ...data }));
    const createPayment = mock(async (data: Record<string, unknown>) => ({
        id: "p1", ...data, account: { name: "Cash", currencyCode }, transaction: { amount: createTransaction.mock.calls.at(-1)?.[0].amount },
    }));
    const update = mock(async () => debt());
    patch(Repo, "createTransaction", createTransaction);
    patch(Repo, "createPayment", createPayment);
    patch(Repo, "update", update);
    return { createTransaction, createPayment, update };
};

beforeEach(() => {
    patch(prisma, "$transaction", async (handler: (tx: unknown) => unknown) => handler(TX));
});
afterEach(() => {
    restore();
    setSystemTime();
});

describe("debts: payments", () => {
    it("records money I owe as an EXPENSE from the account, in the same transaction", async () => {
        patch(Repo, "findById", async () => debt());
        patch(Repo, "sumPaid", async () => money(0));
        const { createTransaction, createPayment, update } = paymentWrites();

        const dto = await Debts.addPayment(actor(), paymentInput);

        const paidAt = new Date("2026-12-10T12:00:00.000Z");
        expect(createTransaction).toHaveBeenCalledWith(
            { userId: USER, accountId: "a1", type: "EXPENSE", amount: money(400), note: expect.stringContaining("Noy"), transactionAt: paidAt },
            TX
        );
        expect(createPayment).toHaveBeenCalledWith(
            { debtId: "d1", accountId: "a1", transactionId: "t1", amount: money(400), paidAt, note: null },
            TX
        );
        expect(update).not.toHaveBeenCalled(); // still ACTIVE: 400 of 1000 paid
        expect(dto).toMatchObject({ id: "p1", amount: 400, paidAt: "2026-12-10", accountName: "Cash" });
    });

    it("records money owed to me as INCOME", async () => {
        patch(Repo, "findById", async () => debt({ direction: "MONEY_OWED_TO_ME" }));
        patch(Repo, "sumPaid", async () => money(0));
        const { createTransaction } = paymentWrites();

        await Debts.addPayment(actor(), { ...paymentInput, note: "first part" });

        expect(createTransaction.mock.calls[0]?.[0]).toMatchObject({ type: "INCOME", note: "first part" });
    });

    it("marks the debt PAID when the last payment covers the rest", async () => {
        patch(Repo, "findById", async () => debt());
        patch(Repo, "sumPaid", async () => money(600));
        const { update } = paymentWrites();

        await Debts.addPayment(actor(), paymentInput);

        expect(update).toHaveBeenCalledWith("d1", { status: "PAID" }, TX);
    });

    it("refuses a payment larger than what is left, in the caller's language", async () => {
        patch(Repo, "findById", async () => debt());
        patch(Repo, "sumPaid", async () => money(700));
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
        patch(Repo, "sumPaid", async () => money(600));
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
        patch(Repo, "sumPaid", async () => money(600));
        const update = mock(async () => debt());
        patch(Repo, "update", update);

        const error = await errorOf(Debts.update(actor(), { debtId: "d1", principalAmount: 500 } as never));

        expect(error?.code).toBe("BAD_REQUEST");
        expect(update).not.toHaveBeenCalled();
    });

    it("sets PAID when the new amount equals what was paid, unless the user picks a status", async () => {
        patch(Repo, "findById", async () => debt());
        patch(Repo, "sumPaid", async () => money(600));
        const update = mock(async (_id: string, data: Record<string, unknown>) => debt(data));
        patch(Repo, "update", update);

        await Debts.update(actor(), { debtId: "d1", principalAmount: 600 } as never);
        await Debts.update(actor(), { debtId: "d1", principalAmount: 600, status: "CANCELLED" } as never);

        expect(update.mock.calls[0]?.[1]).toMatchObject({ principalAmount: money(600), status: "PAID" });
        expect(update.mock.calls[1]?.[1]).toMatchObject({ status: "CANCELLED" });
    });

    it("totals only what is still owed on ACTIVE debts", async () => {
        patch(Repo, "findMany", async () => [
            debt({ id: "d1" }),
            debt({ id: "d2", direction: "MONEY_OWED_TO_ME", principalAmount: money(300) }),
            debt({ id: "d3", status: "CANCELLED", principalAmount: money(9999) }),
        ]);
        patch(Repo, "sumPaidByDebt", async () => [{ debtId: "d1", _sum: { amount: money(250) } }]);

        const result = await Debts.list(actor(), {} as never);

        expect(result.totals).toEqual([{ currencyCode: "LAK", iOwe: 750, owedToMe: 300 }]);
        expect(result.items.find((d) => d.id === "d1")).toMatchObject({ paidAmount: 250, remainingAmount: 750 });
    });

    it("lists only the debts with one contact when asked, still among the caller's own", async () => {
        const findMany = mock<(userId: string, where: Record<string, unknown>) => Promise<unknown[]>>(async () => [debt()]);
        patch(Repo, "findMany", findMany);
        patch(Repo, "sumPaidByDebt", async () => []);

        await Debts.list(actor(), { contactId: "22222222-2222-4222-8222-222222222222" });
        await Debts.list(actor(), { status: "ACTIVE" });

        expect(findMany.mock.calls[0]).toEqual([USER, { contactId: "22222222-2222-4222-8222-222222222222" }] as never);
        expect(findMany.mock.calls[1]).toEqual([USER, { status: "ACTIVE" }] as never);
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

    it("turns a debt overdue at midnight on the user's clock, in the list and in the detail", async () => {
        const due25 = debt({ id: "due-25", dueDate: new Date("2026-12-25T00:00:00.000Z") });
        const due26 = debt({ id: "due-26", dueDate: new Date("2026-12-26T00:00:00.000Z") });
        patch(Repo, "findMany", async () => [due25, due26]);
        patch(Repo, "sumPaidByDebt", async () => []);
        patch(Repo, "findPayments", async () => []);
        patch(Repo, "findById", async (_userId: string, id: string) => (id === "due-25" ? due25 : due26));
        const overdue = async (timezoneOffset?: number) => {
            const { items } = await Debts.list(actor(), { timezoneOffset });
            for (const item of items) {
                expect((await Debts.get(actor(), { debtId: item.id, timezoneOffset })).isOverdue).toBe(item.isOverdue);
            }
            return items.filter((d) => d.isOverdue).map((d) => d.id);
        };

        setSystemTime(new Date("2026-12-25T19:00:00.000Z")); // 02:00 on the 26th in Laos
        expect(await overdue(-420)).toEqual(["due-25"]); // due today is not overdue
        expect(await overdue()).toEqual([]); // UTC when no time zone is sent, as before
        setSystemTime(new Date("2026-12-26T02:00:00.000Z")); // still the 25th in New York
        expect(await overdue(300)).toEqual([]);
    });

    it("refuses an impossible time zone offset, in Lao too", () => {
        const { zodValidationListDebts, zodValidationGetDebt } = getFinanceDebtsValidation("lo");
        const debtId = "22222222-2222-4222-8222-222222222222";
        expect(zodValidationListDebts.safeParse({ timezoneOffset: 5000 }).error?.issues[0]?.message).toMatch(/[\u0E80-\u0EFF]/);
        expect(zodValidationGetDebt.safeParse({ debtId, timezoneOffset: 1.5 }).error?.issues[0]?.message).toMatch(/[\u0E80-\u0EFF]/);
    });
});

describe("debts: currency", () => {
    const thb = (extra: Record<string, unknown> = {}) => debt({ currencyCode: "THB", ...extra });
    /** Updates a debt saved with `current`; returns the error and what was written. */
    const updateWith = async (current: Record<string, unknown>, input: Record<string, unknown>, locale: "en" | "lo" = "en") => {
        patch(Repo, "findById", async () => debt(current));
        patch(Repo, "sumPaid", async () => money(0));
        const update = mock(async (_id: string, data: Record<string, unknown>) => debt({ ...current, ...data }));
        patch(Repo, "update", update);
        const error = await errorOf(Debts.update(actor(locale), { debtId: "d1", ...input }));
        return { error, saved: update.mock.calls[0]?.[1] };
    };

    it("pays a baht debt from a kip account: the debt goes down in baht, the account in kip", async () => {
        patch(Repo, "findById", async () => thb());
        patch(Repo, "sumPaid", async () => money(0));
        const { createTransaction, createPayment, update } = paymentWrites("LAK");

        const dto = await Debts.addPayment(actor(), { ...paymentInput, amount: 100.5, accountAmount: 65_000 });

        expect(createTransaction.mock.calls[0]?.[0]).toMatchObject({ accountId: "a1", type: "EXPENSE", amount: money(65_000) });
        expect(createPayment.mock.calls[0]?.[0]).toMatchObject({ amount: money("100.5"), transactionId: "t1" });
        expect(update).not.toHaveBeenCalled(); // 100.50 of 1000 baht: still active
        expect(dto).toMatchObject({ amount: 100.5, accountAmount: 65_000, accountCurrencyCode: "LAK" });

        // What is left counts the baht, never the kip.
        patch(Repo, "findPayments", async () => [{ id: "p1", accountId: "a1", transactionId: "t1", amount: money("100.5"), paidAt: at, note: null, account: { name: "Cash", currencyCode: "LAK" }, transaction: { amount: money(65_000) } }]);
        expect(await Debts.get(actor(), { debtId: "d1" })).toMatchObject({
            currencyCode: "THB", paidAmount: 100.5, remainingAmount: 899.5, payments: [{ amount: 100.5, accountAmount: 65_000, accountCurrencyCode: "LAK" }],
        });
    });

    it("compares the payment with what is left in the currency of the debt", async () => {
        patch(Repo, "findById", async () => thb());
        patch(Repo, "sumPaid", async () => money(900));
        const { createTransaction, update } = paymentWrites("LAK");

        // 100 baht is all that is left, however many kip it took.
        await Debts.addPayment(actor(), { ...paymentInput, amount: 100, accountAmount: 65_000 });
        expect(update).toHaveBeenCalledWith("d1", { status: "PAID" }, TX);

        expect((await errorOf(Debts.addPayment(actor(), { ...paymentInput, amount: 100.01, accountAmount: 1 })))?.code).toBe("BAD_REQUEST");
        expect(createTransaction).toHaveBeenCalledTimes(1);
    });

    it("needs the amount in the account's currency when the two differ, and refuses two amounts when they do not", async () => {
        patch(Repo, "sumPaid", async () => money(0));
        patch(Repo, "findById", async () => thb());
        const other = paymentWrites("LAK");
        const missing = (locale: "en" | "lo") => errorOf(Debts.addPayment(actor(locale), paymentInput));
        expect(await missing("en")).toMatchObject({ code: "BAD_REQUEST", message: expect.stringContaining("Enter the amount in the currency of the account too") });
        expect((await missing("lo"))?.message).toContain("ບັນຊີ ແລະ ໜີ້ໃຊ້ສະກຸນເງິນຕ່າງກັນ");
        expect((await errorOf(Debts.addPayment(actor(), { ...paymentInput, accountAmount: 65_000.5 })))?.message).toBe("Amounts in LAK cannot have decimals");
        expect(other.createTransaction).not.toHaveBeenCalled();

        const same = paymentWrites("THB");
        expect((await errorOf(Debts.addPayment(actor(), { ...paymentInput, accountAmount: 1 })))?.message).toContain("must be the same");
        expect(same.createTransaction).not.toHaveBeenCalled();
        expect(await Debts.addPayment(actor(), paymentInput)).toMatchObject({ amount: 400, accountAmount: 400, accountCurrencyCode: "THB" });
    });

    it("cannot change the currency of a debt that has payments", async () => {
        const paid = { _count: { payments: 1 } };
        const { error, saved } = await updateWith(paid, { currencyCode: "THB" });
        expect(error).toMatchObject({ code: "CONFLICT", message: expect.stringContaining("already has payments") });
        expect(saved).toBeUndefined();
        expect((await updateWith(paid, { currencyCode: "THB" }, "lo")).error?.message).toContain("ໜີ້ນີ້ມີການຊຳລະແລ້ວ");

        // Its own currency sent again (the form always sends it) is not a change.
        expect((await updateWith(paid, { currencyCode: "LAK", personName: "Noy V." })).error).toBeNull();
        expect((await updateWith({}, { currencyCode: "THB" })).saved).toMatchObject({ currencyCode: "THB" });
    });

    it("changes only to an offered currency that can hold the amount", async () => {
        expect((await updateWith({}, { currencyCode: "EUR" })).error?.message).toBe("Choose one of these currencies: LAK, THB, USD");
        const cents = { currencyCode: "USD", principalAmount: money("10.5") };
        expect((await updateWith(cents, { currencyCode: "LAK" })).error?.message).toBe("Amounts in LAK cannot have decimals");
        expect((await updateWith(cents, { currencyCode: "LAK", principalAmount: 225_000 })).saved)
            .toMatchObject({ currencyCode: "LAK", principalAmount: money(225_000) });
    });

    it("saves the currency of a new debt, kip when none is sent", async () => {
        const create = mock(async (data: Record<string, unknown>) => debt(data));
        patch(Repo, "create", create);
        const input = { direction: "MONEY_I_OWE", personName: "Noy", principalAmount: 10.5 } as const;

        expect(await Debts.create(actor(), { ...input, currencyCode: "USD" })).toMatchObject({ currencyCode: "USD", principalAmount: 10.5, remainingAmount: 10.5 });
        expect(await Debts.create(actor(), { ...input, principalAmount: 1000 })).toMatchObject({ currencyCode: "LAK" });
        expect((await errorOf(Debts.create(actor(), input)))?.message).toBe("Amounts in LAK cannot have decimals");
        expect(create).toHaveBeenCalledTimes(2);
    });

    it("totals each currency on its own, kip first", async () => {
        patch(Repo, "findMany", async () => [
            debt({ id: "u", currencyCode: "USD", principalAmount: money("10.10") }),
            debt({ id: "u2", currencyCode: "USD", principalAmount: money("0.20") }),
            debt({ id: "l" }),
            debt({ id: "t", currencyCode: "THB", direction: "MONEY_OWED_TO_ME", principalAmount: money(50) }),
        ]);
        patch(Repo, "sumPaidByDebt", async () => []);
        expect((await Debts.list(actor(), {})).totals).toEqual([
            { currencyCode: "LAK", iOwe: 1000, owedToMe: 0 },
            { currencyCode: "THB", iOwe: 0, owedToMe: 50 },
            { currencyCode: "USD", iOwe: 10.3, owedToMe: 0 },
        ]);
    });

    it("shared schema: an offered currency, with the cents it has, and a positive account amount", () => {
        const issue = (input: Record<string, unknown>, locale: "en" | "lo" = "en") => {
            const result = getFinanceDebtsValidation(locale).zodValidationCreateDebt
                .safeParse({ direction: "MONEY_I_OWE", personName: "Noy", principalAmount: 100, ...input });
            return result.success ? null : [result.error.issues[0]?.path[0], result.error.issues[0]?.message];
        };
        expect(issue({})).toBeNull();
        expect(issue({ currencyCode: "THB", principalAmount: 10.55 })).toBeNull();
        expect(issue({ principalAmount: 10.5 })).toEqual(["principalAmount", "Amounts in LAK cannot have decimals"]);
        expect(issue({ currencyCode: "EUR" }, "lo")).toEqual(["currencyCode", "ກະລຸນາເລືອກສະກຸນເງິນໃດໜຶ່ງນີ້: LAK, THB, USD"]);

        const ID = "22222222-2222-4222-8222-222222222222";
        const payment = getFinanceDebtsValidation().zodValidationAddDebtPayment;
        const input = { debtId: ID, accountId: ID, amount: 1.5, paidAt: "2024-06-15" };
        expect(payment.safeParse({ ...input, accountAmount: 975 }).success).toBe(true);
        for (const accountAmount of [0, -5, 1.555]) expect(payment.safeParse({ ...input, accountAmount }).success).toBe(false);
    });
});

describe("debts: contact link", () => {
    const CONTACT = "22222222-2222-4222-8222-222222222222";
    const OTHER_CONTACT = "33333333-3333-4333-8333-333333333333";
    const createInput = { direction: "MONEY_I_OWE", personName: "Noy", principalAmount: 1000 } as const;

    /** findById of contacts finds only `owned`; returns the mock to count the checks. */
    const contacts = (...owned: string[]) => {
        const findById = mock(async (_userId: string, id: string) => (owned.includes(id) ? { id } : null));
        patch(ContactsRepo, "findById", findById);
        return findById;
    };

    it("links a new debt to one of the caller's contacts and sends the contact's name and photo", async () => {
        const findById = contacts(CONTACT);
        const create = mock(async (data: Record<string, unknown>) =>
            debt({ ...data, contact: { id: CONTACT, name: "Noy P.", avatarAsset: { id: PHOTO } } }));
        patch(Repo, "create", create);

        const dto = await Debts.create(actor(), { ...createInput, contactId: CONTACT });

        expect(findById.mock.calls[0]).toEqual([USER, CONTACT] as never);
        expect(create.mock.calls[0]?.[0]).toMatchObject({ contactId: CONTACT, personName: "Noy" });
        expect(dto.contact).toEqual({ id: CONTACT, name: "Noy P.", avatarUrl: toContactPhotoUrl(USER, PHOTO) });
    });

    it("saves no link without a contact, and refuses another user's contact", async () => {
        const findById = contacts();
        const create = mock(async (data: Record<string, unknown>) => debt(data));
        patch(Repo, "create", create);

        expect((await Debts.create(actor(), createInput)).contact).toBeNull();
        expect(create.mock.calls[0]?.[0]).toMatchObject({ contactId: null });
        expect(findById).not.toHaveBeenCalled();

        const error = await errorOf(Debts.create(actor(), { ...createInput, contactId: OTHER_CONTACT }));
        expect(error).toMatchObject({ code: "NOT_FOUND", message: "Contact was not found." });
        expect(create).toHaveBeenCalledTimes(1);
    });

    it("on update checks only a new contact; the same one or null is saved without a check", async () => {
        const findById = contacts(OTHER_CONTACT);
        patch(Repo, "findById", async () => debt({ contact: { id: CONTACT, name: "Noy", avatarAsset: null } }));
        patch(Repo, "sumPaid", async () => money(0));
        const update = mock(async (_id: string, data: Record<string, unknown>) => debt(data));
        patch(Repo, "update", update);

        await Debts.update(actor(), { debtId: "d1", contactId: CONTACT });
        await Debts.update(actor(), { debtId: "d1", contactId: null });
        await Debts.update(actor(), { debtId: "d1", title: "Lunch" });
        expect(findById).not.toHaveBeenCalled();
        expect(update.mock.calls.map((call) => call[1].contactId)).toEqual([CONTACT, null, undefined]);

        await Debts.update(actor(), { debtId: "d1", contactId: OTHER_CONTACT });
        expect(findById).toHaveBeenCalledTimes(1);

        findById.mockImplementation(async () => null);
        expect((await errorOf(Debts.update(actor(), { debtId: "d1", contactId: "44444444-4444-4444-8444-444444444444" })))?.code).toBe("NOT_FOUND");
        expect(update).toHaveBeenCalledTimes(4);
    });
});
