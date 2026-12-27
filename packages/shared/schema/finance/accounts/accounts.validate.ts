import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getFinanceFieldValidation } from "../finance.variables";
import { missingChannelField } from "./accounts.constants";
import { getAccountsValidation } from "./accounts.variables";

type AccountRuleFields = Parameters<typeof missingChannelField>[0] & {
    currencyCode: string;
    openingBalance: number;
};

export const getFinanceAccountsValidation = (locale?: Locale) => {
    const {
        zodValidationAccountName,
        zodValidationCurrencyCode,
        zodValidationOfferedCurrencyCode,
        zodValidationAccountChannelCode,
        zodValidationAccountChannelName,
        zodValidationAccountNumber,
        zodValidationOpeningBalance,
        zodValidationTransferAmount,
        zodValidationReceivedAmount,
        sameAccountMessage,
        missingChannelMessages,
    } = getAccountsValidation(locale);
    const {
        currencyAmountIssue,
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

    const accountFields = {
        name: zodValidationAccountName,
        type: zodValidationAccountType,
        currencyCode: zodValidationCurrencyCode,
        channelCode: zodValidationAccountChannelCode.optional(),
        channelName: zodValidationAccountChannelName.optional(),
        accountNumber: zodValidationAccountNumber.optional(),
        openingBalance: zodValidationOpeningBalance,
        note: zodValidationFinanceNote.optional(),
        isDefault: z.boolean().optional(),
    };

    /** Rules between fields: the channel of a bank or e-wallet, and the decimals of the currency. */
    const checkAccount = (data: AccountRuleFields, ctx: z.RefinementCtx) => {
        const missing = missingChannelField(data);
        if (missing) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [missing], message: missingChannelMessages[missing] });
        const issue = currencyAmountIssue(data.openingBalance, data.currencyCode);
        if (issue) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["openingBalance"], message: issue });
    };

    return {
        zodValidationListAccounts: z.object({
            includeInactive: z.boolean().optional(),
        }),
        zodValidationCreateAccount: z
            .object({ ...accountFields, currencyCode: zodValidationOfferedCurrencyCode })
            .superRefine(checkAccount),
        /** The edit form: an account saved with a currency that is no longer offered keeps it. */
        zodValidationEditAccountForm: z.object(accountFields).superRefine(checkAccount),
        // Only the sent fields change, so the server checks the channel rules against the saved account.
        zodValidationUpdateAccount: z.object({
            accountId: zodValidationFinanceAccountId,
            name: zodValidationAccountName.optional(),
            type: zodValidationAccountType.optional(),
            currencyCode: zodValidationCurrencyCode.optional(),
            channelCode: zodValidationAccountChannelCode.optional(),
            channelName: zodValidationAccountChannelName.optional(),
            accountNumber: zodValidationAccountNumber.optional(),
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
            /** Taken out of the first account, in its currency. */
            amount: zodValidationTransferAmount,
            /** Added to the second account, in its currency. Only needed when the two currencies differ. */
            toAmount: zodValidationReceivedAmount.optional(),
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
