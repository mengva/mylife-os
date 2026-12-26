import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";
import {
    DEFAULT_CURRENCY_CODE,
    getDebtsValidation,
    type ZodValidationAddDebtPayment,
    type ZodValidationCreateDebt,
    type ZodValidationDeleteDebt,
    type ZodValidationDeleteDebtPayment,
    type ZodValidationGetDebt,
    type ZodValidationListDebts,
    type ZodValidationUpdateDebt,
} from "@workspace/shared/schema/finance";
import { AppError } from "@/server/utils/util.errors";
import { getFinanceMessage } from "@/server/locales/finance/locale.finance";
import {
    dateOnlyToTimestamp,
    emptyToNull,
    financeError,
    optionalDateOnly,
    requireCurrencyAmounts,
    requireOfferedCurrency,
    requireOtherAmount,
    sumAmounts,
    toDateOnly,
    toDecimalAmount,
    toNumberAmount,
    totalsByCurrency,
    type FinanceActor,
    statusAfterPayments,
    userToday,
} from "../finance.utils";
import { FinanceAccountsServices } from "../accounts/accounts.services";
import { FinanceContactsRepository } from "../contacts/contacts.repository";
import { toContactPhotoUrl } from "@/server/modules/media/media.contactPhotoLink";
import { TrashServices } from "@/server/modules/settings/trash/trash.services";
import { FinanceDebtsRepository as Repo, type DebtPaymentRow, type DebtRow } from "./debts.repository";
import type { DebtDetailDto, DebtDto, DebtListDto, DebtPaymentDto } from "./debts.type";

/** `timezoneOffset` decides the user's "today"; without it a debt turns overdue at midnight UTC. */
const toDebtDto = (actor: FinanceActor, row: DebtRow, paid: number, timezoneOffset?: number): DebtDto => {
    const principal = toNumberAmount(row.principalAmount);
    const dueDate = toDateOnly(row.dueDate);
    return {
        id: row.id,
        direction: row.direction,
        personName: row.personName,
        contact: row.contact
            ? {
                id: row.contact.id,
                name: row.contact.name,
                avatarUrl: row.contact.avatarAsset ? toContactPhotoUrl(actor.userId, row.contact.avatarAsset.id) : null,
            }
            : null,
        title: row.title,
        description: row.description,
        currencyCode: row.currencyCode,
        principalAmount: principal,
        paidAmount: paid,
        remainingAmount: Math.max(0, sumAmounts([principal, -paid])),
        dueDate,
        status: row.status,
        isOverdue: row.status === "ACTIVE" && row.dueDate !== null && row.dueDate < userToday(timezoneOffset),
        paymentCount: row._count.payments,
        createdAt: row.createdAt.toISOString(),
    };
};

const toPaymentDto = (row: DebtPaymentRow): DebtPaymentDto => ({
    id: row.id,
    accountId: row.accountId,
    accountName: row.account.name,
    accountCurrencyCode: row.account.currencyCode,
    transactionId: row.transactionId,
    amount: toNumberAmount(row.amount),
    accountAmount: toNumberAmount(row.transaction.amount),
    paidAt: toDateOnly(row.paidAt) ?? "",
    note: row.note,
});

export class FinanceDebtsServices {
    static async list(actor: FinanceActor, input: ZodValidationListDebts): Promise<DebtListDto> {
        const [rows, sums] = await Promise.all([
            Repo.findMany(actor.userId, {
                ...(input.direction ? { direction: input.direction } : {}),
                ...(input.status ? { status: input.status } : {}),
                ...(input.contactId ? { contactId: input.contactId } : {}),
            }),
            Repo.sumPaidByDebt(actor.userId),
        ]);
        const paidByDebt = new Map(sums.map((s) => [s.debtId, toNumberAmount(s._sum.amount)]));
        const items = rows.map((row) => toDebtDto(actor, row, paidByDebt.get(row.id) ?? 0, input.timezoneOffset));
        const active = items.filter((d) => d.status === "ACTIVE");
        return {
            items,
            totals: totalsByCurrency(active, (debts) => ({
                iOwe: sumAmounts(debts.filter((d) => d.direction === "MONEY_I_OWE").map((d) => d.remainingAmount)),
                owedToMe: sumAmounts(debts.filter((d) => d.direction === "MONEY_OWED_TO_ME").map((d) => d.remainingAmount)),
            })),
        };
    }

    /** A contact the debt may link to: one of the caller's own. */
    private static async requireContact(actor: FinanceActor, contactId: string) {
        if (!(await FinanceContactsRepository.findById(actor.userId, contactId))) {
            return financeError(actor, "contactNotFound", "NOT_FOUND");
        }
    }

    private static async requireDebt(actor: FinanceActor, debtId: string, db?: Prisma.TransactionClient) {
        const debt = await Repo.findById(actor.userId, debtId, db);
        if (!debt) return financeError(actor, "debtNotFound", "NOT_FOUND");
        return debt;
    }

    static async get(actor: FinanceActor, input: ZodValidationGetDebt): Promise<DebtDetailDto> {
        const debt = await this.requireDebt(actor, input.debtId);
        const payments = await Repo.findPayments(debt.id);
        const paid = sumAmounts(payments.map((p) => toNumberAmount(p.amount)));
        return { ...toDebtDto(actor, debt, paid, input.timezoneOffset), payments: payments.map(toPaymentDto) };
    }

    static async create(actor: FinanceActor, input: ZodValidationCreateDebt): Promise<DebtDto> {
        const currencyCode = input.currencyCode ?? DEFAULT_CURRENCY_CODE;
        requireCurrencyAmounts(actor, currencyCode, [input.principalAmount]);
        if (input.contactId) await this.requireContact(actor, input.contactId);
        const row = await Repo.create({
            userId: actor.userId,
            direction: input.direction,
            contactId: input.contactId ?? null,
            personName: input.personName,
            title: emptyToNull(input.title) ?? null,
            description: emptyToNull(input.description) ?? null,
            currencyCode,
            principalAmount: toDecimalAmount(input.principalAmount),
            dueDate: optionalDateOnly(input.dueDate) ?? null,
        });
        return toDebtDto(actor, row, 0);
    }

    static async update(actor: FinanceActor, input: ZodValidationUpdateDebt): Promise<DebtDto> {
        const debt = await this.requireDebt(actor, input.debtId);
        const currencyCode = input.currencyCode ?? debt.currencyCode;
        if (currencyCode !== debt.currencyCode) {
            requireOfferedCurrency(actor, currencyCode);
            // Payments are in the currency of the debt: changing it would change what they are worth.
            if (debt._count.payments > 0) return financeError(actor, "debtCurrencyLocked", "CONFLICT");
        }
        requireCurrencyAmounts(actor, currencyCode, [input.principalAmount ?? toNumberAmount(debt.principalAmount)]);
        // A link kept as it is is not checked again (the contact may be archived since).
        if (input.contactId && input.contactId !== debt.contact?.id) await this.requireContact(actor, input.contactId);
        const paid = await Repo.sumPaid(debt.id);
        const principal = input.principalAmount === undefined ? debt.principalAmount : toDecimalAmount(input.principalAmount);
        if (principal.lt(paid)) return financeError(actor, "principalBelowPaid", "BAD_REQUEST");

        // An explicit status wins; otherwise keep ACTIVE/PAID in line with the new amount.
        const status = input.status ?? statusAfterPayments(debt.status, principal, paid);

        const row = await Repo.update(debt.id, {
            contactId: input.contactId,
            personName: input.personName,
            title: emptyToNull(input.title),
            description: emptyToNull(input.description),
            currencyCode: input.currencyCode,
            principalAmount: input.principalAmount === undefined ? undefined : principal,
            dueDate: optionalDateOnly(input.dueDate),
            status,
        });
        return toDebtDto(actor, row, toNumberAmount(paid));
    }

    /** Deletes the debt, its payments (cascade) and the transactions those payments created. */
    /**
     * Moves the debt to the trash with its payments and their transactions (deleted together, as before).
     * `trashItemId` lets the client offer "Undo".
     */
    static async remove(actor: FinanceActor, input: ZodValidationDeleteDebt): Promise<{ id: string; trashItemId: string }> {
        const debt = await this.requireDebt(actor, input.debtId);
        const trashItemId = await TrashServices.trash(actor.userId, "debt", debt.id);
        if (!trashItemId) return financeError(actor, "debtNotFound", "NOT_FOUND");
        return { id: debt.id, trashItemId };
    }

    /**
     * Records a payment. It also creates the matching transaction, so account balances stay correct:
     * MONEY_I_OWE -> EXPENSE (money leaves the account), MONEY_OWED_TO_ME -> INCOME.
     * The payment is in the currency of the debt, the transaction in the currency of the account.
     */
    static async addPayment(actor: FinanceActor, input: ZodValidationAddDebtPayment): Promise<DebtPaymentDto> {
        const account = await FinanceAccountsServices.requireAccount(actor, input.accountId, { active: true });

        return prisma.$transaction(async (tx) => {
            const debt = await this.requireDebt(actor, input.debtId, tx);
            if (debt.status !== "ACTIVE") return financeError(actor, "debtNotActive", "BAD_REQUEST");

            const accountAmount = requireOtherAmount(
                actor,
                { currencyCode: debt.currencyCode, amount: input.amount },
                { currencyCode: account.currencyCode, amount: input.accountAmount },
                getDebtsValidation(actor.locale).accountAmountRequiredMessage
            );
            const amount = toDecimalAmount(input.amount);
            const paid = await Repo.sumPaid(debt.id, tx);
            const paidAfter = paid.plus(amount);
            if (paidAfter.gt(debt.principalAmount)) {
                throw new AppError(getDebtsValidation(actor.locale).paymentExceedsRemainingMessage, "BAD_REQUEST");
            }

            const paidAt = dateOnlyToTimestamp(input.paidAt);
            const note = emptyToNull(input.note) ?? null;
            const transaction = await Repo.createTransaction(
                {
                    userId: actor.userId,
                    accountId: input.accountId,
                    type: debt.direction === "MONEY_I_OWE" ? "EXPENSE" : "INCOME",
                    amount: accountAmount === null ? amount : toDecimalAmount(accountAmount),
                    note: note ?? getFinanceMessage(actor.locale, "debtPaymentNote", { person: debt.personName }),
                    transactionAt: paidAt,
                },
                tx
            );
            const payment = await Repo.createPayment(
                { debtId: debt.id, accountId: input.accountId, transactionId: transaction.id, amount, paidAt, note },
                tx
            );

            const status = statusAfterPayments(debt.status, debt.principalAmount, paidAfter);
            if (status !== debt.status) await Repo.update(debt.id, { status }, tx);
            return toPaymentDto(payment);
        });
    }

    /**
     * Moves the payment and its transaction to the trash (deleted together, as before), then updates
     * the debt status. `trashItemId` lets the client offer "Undo".
     */
    static async removePayment(
        actor: FinanceActor,
        input: ZodValidationDeleteDebtPayment
    ): Promise<{ id: string; trashItemId: string }> {
        const payment = await Repo.findPayment(actor.userId, input.debtPaymentId);
        if (!payment) return financeError(actor, "paymentNotFound", "NOT_FOUND");

        return prisma.$transaction(async (tx) => {
            const trashItemId = await TrashServices.moveToTrash(tx, actor.userId, "debtPayment", payment.id);
            if (!trashItemId) return financeError(actor, "paymentNotFound", "NOT_FOUND");

            const debt = await this.requireDebt(actor, payment.debtId, tx);
            const status = statusAfterPayments(debt.status, debt.principalAmount, await Repo.sumPaid(debt.id, tx));
            if (status !== debt.status) await Repo.update(debt.id, { status }, tx);
            return { id: payment.id, trashItemId };
        });
    }
}
