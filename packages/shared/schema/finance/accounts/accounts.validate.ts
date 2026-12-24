import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getFinanceFieldValidation } from "../finance.variables";
import { getAccountsValidation } from "./accounts.variables";

export const getFinanceAccountsValidation = (locale?: Locale) => {
    const {
        zodValidationAccountName,
        zodValidationCurrencyCode,
        zodValidationOpeningBalance,
        zodValidationTransferAmount,
        sameAccountMessage,
    } = getAccountsValidation(locale);
    const {
        zodValidationAccountType,
        zodValidationFinanceNote,
        zodValidationFinancePastDate,
        zodValidationFinancePage,
        zodValidationFinanceLimit,
    } = getFinanceFieldValidation(locale);
    const {
        zodValidationFinanceAccountId,
        zodValidationFromAccountId,
        zodValidationToAccountId,
        zodValidationTransferId,
    } = getUuidValidation(locale);

    return {
        zodValidationListAccounts: z.object({
            includeInactive: z.boolean().optional(),
        }),
        zodValidationCreateAccount: z.object({
            name: zodValidationAccountName,
            type: zodValidationAccountType,
            currencyCode: zodValidationCurrencyCode,
            openingBalance: zodValidationOpeningBalance,
            note: zodValidationFinanceNote.optional(),
            isDefault: z.boolean().optional(),
        }),
        zodValidationUpdateAccount: z.object({
            accountId: zodValidationFinanceAccountId,
            name: zodValidationAccountName.optional(),
            type: zodValidationAccountType.optional(),
            currencyCode: zodValidationCurrencyCode.optional(),
            openingBalance: zodValidationOpeningBalance.optional(),
            note: zodValidationFinanceNote.optional(),
            isDefault: z.boolean().optional(),
            isActive: z.boolean().optional(),
        }).strict(),
        zodValidationDeleteAccount: z.object({
            accountId: zodValidationFinanceAccountId,
        }),
        zodValidationListTransfers: z.object({
            accountId: zodValidationFinanceAccountId.optional(),
            page: zodValidationFinancePage,
            limit: zodValidationFinanceLimit,
        }),
        zodValidationCreateTransfer: z.object({
            fromAccountId: zodValidationFromAccountId,
            toAccountId: zodValidationToAccountId,
            amount: zodValidationTransferAmount,
            note: zodValidationFinanceNote.optional(),
            transferredAt: zodValidationFinancePastDate,
        }).refine((data) => data.fromAccountId !== data.toAccountId, {
            message: sameAccountMessage,
            path: ["toAccountId"],
        }),
        zodValidationDeleteTransfer: z.object({
            transferId: zodValidationTransferId,
        }),
    };
};

const defaults = getFinanceAccountsValidation("en");

export const zodValidationListAccounts = defaults.zodValidationListAccounts;
export const zodValidationCreateAccount = defaults.zodValidationCreateAccount;
export const zodValidationUpdateAccount = defaults.zodValidationUpdateAccount;
export const zodValidationDeleteAccount = defaults.zodValidationDeleteAccount;
export const zodValidationListTransfers = defaults.zodValidationListTransfers;
export const zodValidationCreateTransfer = defaults.zodValidationCreateTransfer;
export const zodValidationDeleteTransfer = defaults.zodValidationDeleteTransfer;

export type ZodValidationListAccounts = z.infer<typeof zodValidationListAccounts>;
export type ZodValidationCreateAccount = z.infer<typeof zodValidationCreateAccount>;
export type ZodValidationUpdateAccount = z.infer<typeof zodValidationUpdateAccount>;
export type ZodValidationDeleteAccount = z.infer<typeof zodValidationDeleteAccount>;
export type ZodValidationListTransfersInput = z.input<typeof zodValidationListTransfers>;
export type ZodValidationListTransfers = z.output<typeof zodValidationListTransfers>;
export type ZodValidationCreateTransfer = z.infer<typeof zodValidationCreateTransfer>;
export type ZodValidationDeleteTransfer = z.infer<typeof zodValidationDeleteTransfer>;
