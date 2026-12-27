import {
    type TransactionType,
    type ZodValidationCreateTransaction,
    type ZodValidationDeleteTransaction,
    type ZodValidationListTransactions,
    type ZodValidationUpdateTransaction,
} from "@workspace/shared/schema/finance";
import type { Prisma } from "@/server/generated/client";
import { getTransactionsValidation } from "@workspace/shared/schema/finance";
import { AppError } from "@/server/utils/util.errors";
import { TrashServices } from "@/server/modules/settings/trash/trash.services";
import {
    dateOnlyToDate,
    dateOnlyToTimestamp,
    emptyToNull,
    financeError,
    requireCurrencyAmounts,
    sumAmounts,
    toDateOnly,
    toDecimalAmount,
    toNumberAmount,
    toCategoryColorToken,
    totalsByCurrency,
    type FinanceActor,
} from "../finance.utils";
import { FinanceAccountsServices } from "../accounts/accounts.services";
import { FinanceCategoriesServices } from "../categories/categories.services";
import { FinanceTransactionsRepository as Repo, type TransactionRow } from "./transactions.repository";
import type { TransactionDto, TransactionListDto } from "./transactions.type";

export const toTransactionDto = (row: TransactionRow): TransactionDto => ({
    id: row.id,
    accountId: row.accountId,
    accountName: row.account.name,
    currencyCode: row.account.currencyCode,
    categoryId: row.categoryId,
    categoryName: row.category?.name ?? null,
    categoryIcon: row.category?.icon ?? null,
    categoryColor: toCategoryColorToken(row.category?.color),
    type: row.type,
    bucket: row.bucket,
    amount: toNumberAmount(row.amount),
    note: row.note,
    totalBillAmount: row.totalBillAmount == null ? null : toNumberAmount(row.totalBillAmount),
    sharedWith: row.sharedWith,
    isSettled: row.isSettled,
    transactionAt: toDateOnly(row.transactionAt) ?? "",
    isDebtPayment: row.debtPayment !== null,
    isSavingsContribution: row.savingsContribution !== null,
    attachmentCount: row._count.attachments,
    createdAt: row.createdAt.toISOString(),
});

export class FinanceTransactionsServices {
    static async list(actor: FinanceActor, input: ZodValidationListTransactions): Promise<TransactionListDto> {
        const search = input.search?.trim();
        const transactionAt: Prisma.DateTimeFilter = {};
        if (input.from) transactionAt.gte = dateOnlyToDate(input.from);
        if (input.to) {
            const end = dateOnlyToDate(input.to);
            end.setUTCDate(end.getUTCDate() + 1);
            transactionAt.lt = end;
        }

        // userId always comes from the session, never from the client.
        const where: Prisma.TransactionWhereInput = {
            userId: actor.userId,
            ...(input.type ? { type: input.type } : {}),
            ...(input.accountId ? { accountId: input.accountId } : {}),
            ...(input.categoryId ? { categoryId: input.categoryId } : {}),
            ...(input.from || input.to ? { transactionAt } : {}),
            ...(search
                ? {
                    OR: [
                        { note: { contains: search, mode: "insensitive" } },
                        { sharedWith: { contains: search, mode: "insensitive" } },
                        { category: { name: { contains: search, mode: "insensitive" } } },
                    ],
                }
                : {}),
        };

        const [[rows, total, sums], accounts] = await Promise.all([
            Repo.findPage(where, (input.page - 1) * input.limit, input.limit),
            Repo.findAccountCurrencies(actor.userId),
        ]);
        const currencyById = new Map(accounts.map((account) => [account.id, account.currencyCode]));
        const amounts = sums.flatMap((row) => {
            const currencyCode = currencyById.get(row.accountId);
            return currencyCode ? [{ currencyCode, type: row.type, amount: toNumberAmount(row._sum.amount) }] : [];
        });
        const totals = totalsByCurrency(amounts, (inCurrency) => {
            const sumOf = (type: TransactionType) => sumAmounts(inCurrency.filter((row) => row.type === type).map((row) => row.amount));
            const income = sumOf("INCOME");
            const expense = sumOf("EXPENSE");
            return { income, expense, net: sumAmounts([income, -expense]) };
        });

        return {
            items: rows.map(toTransactionDto),
            total,
            page: input.page,
            limit: input.limit,
            totals,
        };
    }

    /**
     * Checks the category for a transaction and returns the bucket to store.
     * The bucket is always taken from the category, never from the client.
     */
    /** Also used by recurring items. */
    static async resolveCategory(actor: FinanceActor, categoryId: string | null, type: TransactionType, mustBeActive: boolean) {
        if (!categoryId) return { categoryId: null, bucket: null };
        const category = await FinanceCategoriesServices.requireCategory(actor, categoryId, { active: mustBeActive });
        if (category.type !== type) return financeError(actor, "categoryTypeMismatch", "BAD_REQUEST");
        return { categoryId: category.id, bucket: type === "EXPENSE" ? category.bucket : null };
    }

    static async create(actor: FinanceActor, input: ZodValidationCreateTransaction): Promise<TransactionDto> {
        const account = await FinanceAccountsServices.requireAccount(actor, input.accountId, { active: true });
        requireCurrencyAmounts(actor, account.currencyCode, [input.amount, input.totalBillAmount]);
        const { categoryId, bucket } = await this.resolveCategory(actor, input.categoryId ?? null, input.type, true);

        const row = await Repo.create({
            userId: actor.userId,
            accountId: input.accountId,
            categoryId,
            type: input.type,
            bucket,
            amount: toDecimalAmount(input.amount),
            note: emptyToNull(input.note) ?? null,
            totalBillAmount: input.totalBillAmount == null ? null : toDecimalAmount(input.totalBillAmount),
            sharedWith: emptyToNull(input.sharedWith) ?? null,
            isSettled: input.isSettled ?? true,
            transactionAt: dateOnlyToTimestamp(input.transactionAt),
        });
        return toTransactionDto(row);
    }

    static async update(actor: FinanceActor, input: ZodValidationUpdateTransaction): Promise<TransactionDto> {
        const current = await Repo.findById(actor.userId, input.transactionId);
        if (!current) return financeError(actor, "transactionNotFound", "NOT_FOUND");
        if (current.debtPayment) return financeError(actor, "transactionLinkedToDebt", "CONFLICT");
        if (current.savingsContribution) return financeError(actor, "transactionLinkedToSavings", "CONFLICT");

        let currencyCode = current.account.currencyCode;
        if (input.accountId && input.accountId !== current.accountId) {
            const account = await FinanceAccountsServices.requireAccount(actor, input.accountId, { active: true });
            // 100,000 kip must not become 100,000 dollars: the amounts are entered again.
            const amountsSent =
                input.amount !== undefined && (current.totalBillAmount == null || input.totalBillAmount !== undefined);
            if (account.currencyCode !== currencyCode && !amountsSent) {
                return financeError(actor, "transactionAmountRequired", "BAD_REQUEST");
            }
            currencyCode = account.currencyCode;
        }

        const type = input.type ?? current.type;
        const nextCategoryId = input.categoryId === undefined ? current.categoryId : input.categoryId;
        const categoryChanged = nextCategoryId !== current.categoryId || type !== current.type;
        const { categoryId, bucket } = categoryChanged
            ? await this.resolveCategory(actor, nextCategoryId, type, nextCategoryId !== current.categoryId)
            : { categoryId: current.categoryId, bucket: current.bucket };

        const amount = input.amount ?? toNumberAmount(current.amount);
        const totalBill =
            input.totalBillAmount === undefined
                ? current.totalBillAmount == null ? null : toNumberAmount(current.totalBillAmount)
                : input.totalBillAmount;
        requireCurrencyAmounts(actor, currencyCode, [amount, totalBill]);
        if (totalBill != null && totalBill < amount) {
            // Same rule as the shared schema, checked again on the merged values.
            throw new AppError(getTransactionsValidation(actor.locale).billLessThanAmountMessage, "BAD_REQUEST");
        }

        const row = await Repo.update(current.id, {
            accountId: input.accountId,
            categoryId,
            type: input.type,
            bucket,
            amount: input.amount === undefined ? undefined : toDecimalAmount(input.amount),
            note: emptyToNull(input.note),
            totalBillAmount:
                input.totalBillAmount === undefined
                    ? undefined
                    : input.totalBillAmount === null ? null : toDecimalAmount(input.totalBillAmount),
            sharedWith: emptyToNull(input.sharedWith),
            isSettled: input.isSettled,
            transactionAt: input.transactionAt ? dateOnlyToTimestamp(input.transactionAt) : undefined,
        });
        return toTransactionDto(row);
    }

    /** Moves the transaction to the trash (restorable for TRASH_RETENTION_DAYS); `trashItemId` is for "Undo". */
    static async remove(
        actor: FinanceActor,
        input: ZodValidationDeleteTransaction
    ): Promise<{ id: string; trashItemId: string }> {
        const current = await Repo.findById(actor.userId, input.transactionId);
        if (!current) return financeError(actor, "transactionNotFound", "NOT_FOUND");
        if (current.debtPayment) return financeError(actor, "transactionLinkedToDebt", "CONFLICT");
        if (current.savingsContribution) return financeError(actor, "transactionLinkedToSavings", "CONFLICT");
        const trashItemId = await TrashServices.trash(actor.userId, "transaction", current.id);
        if (!trashItemId) return financeError(actor, "transactionNotFound", "NOT_FOUND");
        return { id: current.id, trashItemId };
    }
}
