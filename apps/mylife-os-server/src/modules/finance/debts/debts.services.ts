import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";
import {
    getDebtsValidation,
    type DebtStatus,
    type ZodValidationAddDebtPayment,
    type ZodValidationCreateDebt,
    type ZodValidationDeleteDebt,
    type ZodValidationDeleteDebtPayment,
    type ZodValidationGetDebt,
    type ZodValidationListDebts,
    type ZodValidationUpdateDebt,
} from "@/server/packages/schema/finance";
import { AppError } from "@/server/utils/util.errors";
import { getFinanceMessage } from "@/server/locales/finance/locale.finance";
import {
    dateOnlyToTimestamp,
    emptyToNull,
    financeError,
    optionalDateOnly,
    toBigIntAmount,
    toDateOnly,
    toNumberAmount,
    type FinanceActor,
} from "../finance.utils";
import { FinanceAccountsServices } from "../accounts/accounts.services";
import { FinanceDebtsRepository as Repo, type DebtPaymentRow, type DebtRow } from "./debts.repository";
import type { DebtDetailDto, DebtDto, DebtListDto, DebtPaymentDto } from "./debts.type";

const todayDateOnly = () => new Date().toISOString().slice(0, 10);

const toDebtDto = (row: DebtRow, paid: number): DebtDto => {
    const principal = toNumberAmount(row.principalAmount);
    const dueDate = toDateOnly(row.dueDate);
    return {
        id: row.id,
        direction: row.direction,
        personName: row.personName,
        title: row.title,
        description: row.description,
        principalAmount: principal,
        paidAmount: paid,
        remainingAmount: Math.max(0, principal - paid),
        dueDate,
        status: row.status,
        isOverdue: row.status === "ACTIVE" && dueDate !== null && dueDate < todayDateOnly(),
        paymentCount: row._count.payments,
        createdAt: row.createdAt.toISOString(),
    };
};

const toPaymentDto = (row: DebtPaymentRow): DebtPaymentDto => ({
    id: row.id,
    accountId: row.accountId,
    accountName: row.account.name,
    transactionId: row.transactionId,
    amount: toNumberAmount(row.amount),
    paidAt: toDateOnly(row.paidAt) ?? "",
    note: row.note,
});

/** ACTIVE <-> PAID follows the remaining amount; CANCELLED is only set by the user. */
const statusAfterPayments = (current: DebtStatus, principal: bigint, paid: bigint): DebtStatus => {
    if (current === "CANCELLED") return current;
    return paid >= principal ? "PAID" : "ACTIVE";
};

export class FinanceDebtsServices {
    static async list(actor: FinanceActor, input: ZodValidationListDebts): Promise<DebtListDto> {
        const [rows, sums] = await Promise.all([
            Repo.findMany(actor.userId, {
                ...(input.direction ? { direction: input.direction } : {}),
                ...(input.status ? { status: input.status } : {}),
            }),
            Repo.sumPaidByDebt(actor.userId),
        ]);
        const paidByDebt = new Map(sums.map((s) => [s.debtId, toNumberAmount(s._sum.amount)]));
        const items = rows.map((row) => toDebtDto(row, paidByDebt.get(row.id) ?? 0));
        const active = items.filter((d) => d.status === "ACTIVE");
        return {
            items,
            totals: {
                iOwe: active.filter((d) => d.direction === "MONEY_I_OWE").reduce((s, d) => s + d.remainingAmount, 0),
                owedToMe: active.filter((d) => d.direction === "MONEY_OWED_TO_ME").reduce((s, d) => s + d.remainingAmount, 0),
            },
        };
    }

    private static async requireDebt(actor: FinanceActor, debtId: string, db?: Prisma.TransactionClient) {
        const debt = await Repo.findById(actor.userId, debtId, db);
        if (!debt) return financeError(actor, "debtNotFound", "NOT_FOUND");
        return debt;
    }

    static async get(actor: FinanceActor, input: ZodValidationGetDebt): Promise<DebtDetailDto> {
        const debt = await this.requireDebt(actor, input.debtId);
        const payments = await Repo.findPayments(debt.id);
        const paid = payments.reduce((sum, p) => sum + toNumberAmount(p.amount), 0);
        return { ...toDebtDto(debt, paid), payments: payments.map(toPaymentDto) };
    }

    static async create(actor: FinanceActor, input: ZodValidationCreateDebt): Promise<DebtDto> {
        const row = await Repo.create({
            userId: actor.userId,
            direction: input.direction,
            personName: input.personName,
            title: emptyToNull(input.title) ?? null,
            description: emptyToNull(input.description) ?? null,
            principalAmount: toBigIntAmount(input.principalAmount),
            dueDate: optionalDateOnly(input.dueDate) ?? null,
        });
        return toDebtDto(row, 0);
    }

    static async update(actor: FinanceActor, input: ZodValidationUpdateDebt): Promise<DebtDto> {
        const debt = await this.requireDebt(actor, input.debtId);
        const paid = await Repo.sumPaid(debt.id);
        const principal = input.principalAmount === undefined ? debt.principalAmount : toBigIntAmount(input.principalAmount);
        if (principal < paid) return financeError(actor, "principalBelowPaid", "BAD_REQUEST");

        // An explicit status wins; otherwise keep ACTIVE/PAID in line with the new amount.
        const status = input.status ?? statusAfterPayments(debt.status, principal, paid);

        const row = await Repo.update(debt.id, {
            personName: input.personName,
            title: emptyToNull(input.title),
            description: emptyToNull(input.description),
            principalAmount: input.principalAmount === undefined ? undefined : principal,
            dueDate: optionalDateOnly(input.dueDate),
            status,
        });
        return toDebtDto(row, toNumberAmount(paid));
    }

    /** Deletes the debt, its payments (cascade) and the transactions those payments created. */
    static async remove(actor: FinanceActor, input: ZodValidationDeleteDebt): Promise<{ id: string }> {
        const debt = await this.requireDebt(actor, input.debtId);
        return prisma.$transaction(async (tx) => {
            const links = await Repo.findPaymentTransactionIds(debt.id, tx);
            const deleted = await Repo.delete(debt.id, tx);
            if (links.length > 0) await Repo.deleteTransactions(links.map((l) => l.transactionId), tx);
            return deleted;
        });
    }

    /**
     * Records a payment. It also creates the matching transaction, so account balances stay correct:
     * MONEY_I_OWE -> EXPENSE (money leaves the account), MONEY_OWED_TO_ME -> INCOME.
     */
    static async addPayment(actor: FinanceActor, input: ZodValidationAddDebtPayment): Promise<DebtPaymentDto> {
        await FinanceAccountsServices.requireAccount(actor, input.accountId, { active: true });

        return prisma.$transaction(async (tx) => {
            const debt = await this.requireDebt(actor, input.debtId, tx);
            if (debt.status !== "ACTIVE") return financeError(actor, "debtNotActive", "BAD_REQUEST");

            const amount = toBigIntAmount(input.amount);
            const paid = await Repo.sumPaid(debt.id, tx);
            if (paid + amount > debt.principalAmount) {
                throw new AppError(getDebtsValidation(actor.locale).paymentExceedsRemainingMessage, "BAD_REQUEST");
            }

            const paidAt = dateOnlyToTimestamp(input.paidAt);
            const note = emptyToNull(input.note) ?? null;
            const transaction = await Repo.createTransaction(
                {
                    userId: actor.userId,
                    accountId: input.accountId,
                    type: debt.direction === "MONEY_I_OWE" ? "EXPENSE" : "INCOME",
                    amount,
                    note: note ?? getFinanceMessage(actor.locale, "debtPaymentNote", { person: debt.personName }),
                    transactionAt: paidAt,
                },
                tx
            );
            const payment = await Repo.createPayment(
                { debtId: debt.id, accountId: input.accountId, transactionId: transaction.id, amount, paidAt, note },
                tx
            );

            const status = statusAfterPayments(debt.status, debt.principalAmount, paid + amount);
            if (status !== debt.status) await Repo.update(debt.id, { status }, tx);
            return toPaymentDto(payment);
        });
    }

    static async removePayment(actor: FinanceActor, input: ZodValidationDeleteDebtPayment): Promise<{ id: string }> {
        const payment = await Repo.findPayment(actor.userId, input.debtPaymentId);
        if (!payment) return financeError(actor, "paymentNotFound", "NOT_FOUND");

        return prisma.$transaction(async (tx) => {
            const deleted = await Repo.deletePayment(payment.id, tx);
            await Repo.deleteTransactions([payment.transactionId], tx);

            const debt = await this.requireDebt(actor, payment.debtId, tx);
            const status = statusAfterPayments(debt.status, debt.principalAmount, await Repo.sumPaid(debt.id, tx));
            if (status !== debt.status) await Repo.update(debt.id, { status }, tx);
            return deleted;
        });
    }
}
