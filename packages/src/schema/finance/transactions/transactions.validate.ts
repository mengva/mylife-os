import { z } from "zod";
import { getFinanceValidationMessage } from "../../../locale/finance";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getFinanceFieldValidation } from "../finance.variables";
import { getTransactionsValidation } from "./transactions.variables";

export const getFinanceTransactionsValidation = (locale?: Locale) => {
    const { zodValidationSharedWith, zodValidationTotalBillAmount, billLessThanAmountMessage } =
        getTransactionsValidation(locale);
    const {
        zodValidationFinanceAmount,
        zodValidationFinanceNote,
        zodValidationFinancePastDate,
        zodValidationFinanceFromDate,
        zodValidationFinanceToDate,
        zodValidationFinanceSearch,
        zodValidationFinancePage,
        zodValidationFinanceLimit,
        zodValidationTransactionType,
    } = getFinanceFieldValidation(locale);
    const { zodValidationFinanceAccountId, zodValidationCategoryId, zodValidationTransactionId } =
        getUuidValidation(locale);

    /** When a shared bill is given, it cannot be smaller than the user's own share. */
    const billCoversAmount = (data: { amount?: number; totalBillAmount?: number | null }) =>
        data.totalBillAmount == null || data.amount == null || data.totalBillAmount >= data.amount;

    return {
        zodValidationListTransactions: z.object({
            page: zodValidationFinancePage,
            limit: zodValidationFinanceLimit,
            type: zodValidationTransactionType.optional(),
            accountId: zodValidationFinanceAccountId.optional(),
            categoryId: zodValidationCategoryId.optional(),
            from: zodValidationFinanceFromDate.optional(),
            to: zodValidationFinanceToDate.optional(),
            search: zodValidationFinanceSearch.optional(),
        }).refine((data) => !data.from || !data.to || data.from <= data.to, {
            message: getFinanceValidationMessage(locale, "dateRangeInvalid"),
            path: ["to"],
        }),
        zodValidationCreateTransaction: z.object({
            accountId: zodValidationFinanceAccountId,
            categoryId: zodValidationCategoryId.nullish(),
            type: zodValidationTransactionType,
            amount: zodValidationFinanceAmount,
            note: zodValidationFinanceNote.optional(),
            transactionAt: zodValidationFinancePastDate,
            sharedWith: zodValidationSharedWith.optional(),
            totalBillAmount: zodValidationTotalBillAmount.nullish(),
            isSettled: z.boolean().optional(),
        }).refine(billCoversAmount, { message: billLessThanAmountMessage, path: ["totalBillAmount"] }),
        zodValidationUpdateTransaction: z.object({
            transactionId: zodValidationTransactionId,
            accountId: zodValidationFinanceAccountId.optional(),
            categoryId: zodValidationCategoryId.nullish(),
            type: zodValidationTransactionType.optional(),
            amount: zodValidationFinanceAmount.optional(),
            note: zodValidationFinanceNote.optional(),
            transactionAt: zodValidationFinancePastDate.optional(),
            sharedWith: zodValidationSharedWith.optional(),
            totalBillAmount: zodValidationTotalBillAmount.nullish(),
            isSettled: z.boolean().optional(),
        }).strict().refine(billCoversAmount, { message: billLessThanAmountMessage, path: ["totalBillAmount"] }),
        zodValidationDeleteTransaction: z.object({
            transactionId: zodValidationTransactionId,
        }),
    };
};

const defaults = getFinanceTransactionsValidation("en");

export const zodValidationListTransactions = defaults.zodValidationListTransactions;
export const zodValidationCreateTransaction = defaults.zodValidationCreateTransaction;
export const zodValidationUpdateTransaction = defaults.zodValidationUpdateTransaction;
export const zodValidationDeleteTransaction = defaults.zodValidationDeleteTransaction;

export type ZodValidationListTransactionsInput = z.input<typeof zodValidationListTransactions>;
export type ZodValidationListTransactions = z.output<typeof zodValidationListTransactions>;
export type ZodValidationCreateTransaction = z.infer<typeof zodValidationCreateTransaction>;
export type ZodValidationUpdateTransaction = z.infer<typeof zodValidationUpdateTransaction>;
export type ZodValidationDeleteTransaction = z.infer<typeof zodValidationDeleteTransaction>;
