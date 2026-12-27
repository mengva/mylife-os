import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getDashboardFieldValidation } from "../../dashboard/dashboard.variables";
import { getFinanceFieldValidation } from "../finance.variables";
import { getAccountsValidation } from "../accounts/accounts.variables";
import { getRecurringValidation } from "./recurring.variables";

/** False when both dates are there and the end comes first ("YYYY-MM-DD" text sorts by date). */
const endsAfterStart = (data: { startDate?: string; endDate?: string | null }) =>
    !data.startDate || !data.endDate || data.startDate <= data.endDate;

export const getFinanceRecurringValidation = (locale?: Locale) => {
    const {
        zodValidationRecurringTitle,
        zodValidationRecurringAmount,
        zodValidationRecurringAccountAmount,
        zodValidationRecurrenceInterval,
        zodValidationRecurringStartDate,
        zodValidationRecurringEndDate,
        zodValidationRecurringDueDate,
        endBeforeStartMessage,
    } = getRecurringValidation(locale);
    const { zodValidationCurrencyCode, zodValidationOfferedCurrencyCode } = getAccountsValidation(locale);
    const {
        checkCurrencyAmount,
        zodValidationFinanceLimit,
        zodValidationFinanceNote,
        zodValidationFinancePage,
        zodValidationFinancePastDate,
        zodValidationTransactionType,
    } = getFinanceFieldValidation(locale);
    const {
        zodValidationCategoryId,
        zodValidationFinanceAccountId,
        zodValidationRecurringExpenseId,
        zodValidationRecurringExpenseLogId,
    } = getUuidValidation(locale);
    // Minutes, as returned by `Date.getTimezoneOffset()`; decides which day is the user's "today".
    const timezoneOffset = getDashboardFieldValidation(locale).zodValidationDashboardTimezoneOffset.default(0);

    /** What the user can change while recording one due date. Left out = as saved in the item. */
    const recordFields = {
        accountId: zodValidationFinanceAccountId.optional(),
        /** In the currency of the item. */
        amount: zodValidationRecurringAmount.optional(),
        /** Taken from (or added to) the account, in its currency. Only needed when the two currencies differ. */
        accountAmount: zodValidationRecurringAccountAmount.optional(),
        /** Day of the transaction: the day it was really paid or received. */
        transactionAt: zodValidationFinancePastDate,
        note: zodValidationFinanceNote.optional(),
    };

    return {
        zodValidationListRecurring: z.object({
            /** Paused items too (default: yes). */
            includeInactive: z.boolean().optional(),
        }),
        zodValidationCreateRecurring: z.object({
            title: zodValidationRecurringTitle,
            type: zodValidationTransactionType,
            amount: zodValidationRecurringAmount,
            /** Kip when left out. */
            currencyCode: zodValidationOfferedCurrencyCode.optional(),
            categoryId: zodValidationCategoryId.nullish(),
            /** The usual account; another one can be chosen when recording. */
            accountId: zodValidationFinanceAccountId.nullish(),
            interval: zodValidationRecurrenceInterval,
            startDate: zodValidationRecurringStartDate,
            endDate: zodValidationRecurringEndDate,
            timezoneOffset,
        }).superRefine((data, ctx) => {
            checkCurrencyAmount("amount")(data, ctx);
            if (!endsAfterStart(data)) {
                ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["endDate"], message: endBeforeStartMessage });
            }
        }),
        zodValidationUpdateRecurring: z.object({
            recurringExpenseId: zodValidationRecurringExpenseId,
            title: zodValidationRecurringTitle.optional(),
            type: zodValidationTransactionType.optional(),
            amount: zodValidationRecurringAmount.optional(),
            /** The server asks for the amount again when the currency changes. */
            currencyCode: zodValidationCurrencyCode.optional(),
            /** Left out = unchanged; null = none. */
            categoryId: zodValidationCategoryId.nullish(),
            accountId: zodValidationFinanceAccountId.nullish(),
            interval: zodValidationRecurrenceInterval.optional(),
            startDate: zodValidationRecurringStartDate.optional(),
            endDate: zodValidationRecurringEndDate,
            /** false = paused. */
            isActive: z.boolean().optional(),
            timezoneOffset,
        }).strict().refine(endsAfterStart, { message: endBeforeStartMessage, path: ["endDate"] }),
        zodValidationDeleteRecurring: z.object({
            recurringExpenseId: zodValidationRecurringExpenseId,
        }),
        zodValidationRecordRecurring: z.object({
            recurringExpenseId: zodValidationRecurringExpenseId,
            /** The due date the user saw: a second click finds it already recorded. */
            dueDate: zodValidationRecurringDueDate,
            ...recordFields,
        }),
        zodValidationSkipRecurring: z.object({
            recurringExpenseId: zodValidationRecurringExpenseId,
            dueDate: zodValidationRecurringDueDate,
        }),
        zodValidationListRecurringHistory: z.object({
            recurringExpenseId: zodValidationRecurringExpenseId,
            page: zodValidationFinancePage,
            limit: zodValidationFinanceLimit,
        }),
        zodValidationRecordRecurringAgain: z.object({
            recurringExpenseLogId: zodValidationRecurringExpenseLogId,
            ...recordFields,
        }),
    };
};

const defaults = getFinanceRecurringValidation("en");

export const zodValidationListRecurring = defaults.zodValidationListRecurring;
export const zodValidationCreateRecurring = defaults.zodValidationCreateRecurring;
export const zodValidationUpdateRecurring = defaults.zodValidationUpdateRecurring;
export const zodValidationDeleteRecurring = defaults.zodValidationDeleteRecurring;
export const zodValidationRecordRecurring = defaults.zodValidationRecordRecurring;
export const zodValidationSkipRecurring = defaults.zodValidationSkipRecurring;
export const zodValidationListRecurringHistory = defaults.zodValidationListRecurringHistory;
export const zodValidationRecordRecurringAgain = defaults.zodValidationRecordRecurringAgain;

export type ZodValidationListRecurring = z.infer<typeof zodValidationListRecurring>;
/** Form values, before the defaults are filled in. */
export type ZodValidationCreateRecurringInput = z.input<typeof zodValidationCreateRecurring>;
export type ZodValidationCreateRecurring = z.infer<typeof zodValidationCreateRecurring>;
export type ZodValidationUpdateRecurring = z.infer<typeof zodValidationUpdateRecurring>;
export type ZodValidationDeleteRecurring = z.infer<typeof zodValidationDeleteRecurring>;
export type ZodValidationRecordRecurring = z.infer<typeof zodValidationRecordRecurring>;
export type ZodValidationSkipRecurring = z.infer<typeof zodValidationSkipRecurring>;
export type ZodValidationListRecurringHistory = z.infer<typeof zodValidationListRecurringHistory>;
export type ZodValidationRecordRecurringAgain = z.infer<typeof zodValidationRecordRecurringAgain>;
