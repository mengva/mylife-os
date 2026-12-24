import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getFinanceFieldValidation } from "../finance.variables";
import { getDebtsValidation } from "./debts.variables";

export const getFinanceDebtsValidation = (locale?: Locale) => {
    const {
        zodValidationDebtPersonName,
        zodValidationDebtTitle,
        zodValidationDebtPrincipalAmount,
        zodValidationDebtDueDate,
        zodValidationDebtPaymentAmount,
    } = getDebtsValidation(locale);
    const {
        zodValidationDebtDirection,
        zodValidationDebtStatus,
        zodValidationFinanceDescription,
        zodValidationFinanceNote,
        zodValidationFinancePastDate,
    } = getFinanceFieldValidation(locale);
    const { zodValidationContactId, zodValidationDebtId, zodValidationDebtPaymentId, zodValidationFinanceAccountId } =
        getUuidValidation(locale);

    return {
        zodValidationListDebts: z.object({
            direction: zodValidationDebtDirection.optional(),
            status: zodValidationDebtStatus.optional(),
            /** Only the debts with this contact (the totals follow). */
            contactId: zodValidationContactId.optional(),
        }),
        zodValidationGetDebt: z.object({
            debtId: zodValidationDebtId,
        }),
        zodValidationCreateDebt: z.object({
            direction: zodValidationDebtDirection,
            /** The contact this debt is with (optional). The debt keeps its own personName. */
            contactId: zodValidationContactId.nullish(),
            personName: zodValidationDebtPersonName,
            title: zodValidationDebtTitle.optional(),
            description: zodValidationFinanceDescription.optional(),
            principalAmount: zodValidationDebtPrincipalAmount,
            dueDate: zodValidationDebtDueDate,
        }),
        zodValidationUpdateDebt: z.object({
            debtId: zodValidationDebtId,
            /** Left out = unchanged; null = no contact. */
            contactId: zodValidationContactId.nullable().optional(),
            personName: zodValidationDebtPersonName.optional(),
            title: zodValidationDebtTitle.optional(),
            description: zodValidationFinanceDescription.optional(),
            principalAmount: zodValidationDebtPrincipalAmount.optional(),
            dueDate: zodValidationDebtDueDate,
            status: zodValidationDebtStatus.optional(),
        }).strict(),
        zodValidationDeleteDebt: z.object({
            debtId: zodValidationDebtId,
        }),
        zodValidationAddDebtPayment: z.object({
            debtId: zodValidationDebtId,
            accountId: zodValidationFinanceAccountId,
            amount: zodValidationDebtPaymentAmount,
            paidAt: zodValidationFinancePastDate,
            note: zodValidationFinanceNote.optional(),
        }),
        zodValidationDeleteDebtPayment: z.object({
            debtPaymentId: zodValidationDebtPaymentId,
        }),
    };
};

const defaults = getFinanceDebtsValidation("en");

export const zodValidationListDebts = defaults.zodValidationListDebts;
export const zodValidationGetDebt = defaults.zodValidationGetDebt;
export const zodValidationCreateDebt = defaults.zodValidationCreateDebt;
export const zodValidationUpdateDebt = defaults.zodValidationUpdateDebt;
export const zodValidationDeleteDebt = defaults.zodValidationDeleteDebt;
export const zodValidationAddDebtPayment = defaults.zodValidationAddDebtPayment;
export const zodValidationDeleteDebtPayment = defaults.zodValidationDeleteDebtPayment;

export type ZodValidationListDebts = z.infer<typeof zodValidationListDebts>;
export type ZodValidationGetDebt = z.infer<typeof zodValidationGetDebt>;
export type ZodValidationCreateDebt = z.infer<typeof zodValidationCreateDebt>;
export type ZodValidationUpdateDebt = z.infer<typeof zodValidationUpdateDebt>;
export type ZodValidationDeleteDebt = z.infer<typeof zodValidationDeleteDebt>;
export type ZodValidationAddDebtPayment = z.infer<typeof zodValidationAddDebtPayment>;
export type ZodValidationDeleteDebtPayment = z.infer<typeof zodValidationDeleteDebtPayment>;
