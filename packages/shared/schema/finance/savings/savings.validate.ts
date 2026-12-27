import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getFinanceFieldValidation } from "../finance.variables";
import { getAccountsValidation } from "../accounts/accounts.variables";
import { getSavingsValidation } from "./savings.variables";

export const getFinanceSavingsValidation = (locale?: Locale) => {
    const {
        zodValidationSavingsGoalTitle,
        zodValidationSavingsTargetAmount,
        zodValidationSavingsTargetDate,
        zodValidationContributionAmount,
        zodValidationSavingsAccountAmount,
    } = getSavingsValidation(locale);
    const { zodValidationCurrencyCode, zodValidationOfferedCurrencyCode } = getAccountsValidation(locale);
    const {
        checkCurrencyAmount,
        zodValidationFinanceDescription,
        zodValidationFinanceNote,
        zodValidationFinancePastDate,
    } = getFinanceFieldValidation(locale);
    const { zodValidationFinanceAccountId, zodValidationSavingsGoalId, zodValidationSavingsContributionId } =
        getUuidValidation(locale);

    return {
        zodValidationListSavingsGoals: z.object({
            includeCompleted: z.boolean().optional(),
        }),
        zodValidationGetSavingsGoal: z.object({
            savingsGoalId: zodValidationSavingsGoalId,
        }),
        zodValidationCreateSavingsGoal: z.object({
            title: zodValidationSavingsGoalTitle,
            description: zodValidationFinanceDescription.optional(),
            /** Kip when left out. */
            currencyCode: zodValidationOfferedCurrencyCode.optional(),
            targetAmount: zodValidationSavingsTargetAmount,
            targetDate: zodValidationSavingsTargetDate,
        }).superRefine(checkCurrencyAmount("targetAmount")),
        zodValidationUpdateSavingsGoal: z.object({
            savingsGoalId: zodValidationSavingsGoalId,
            title: zodValidationSavingsGoalTitle.optional(),
            description: zodValidationFinanceDescription.optional(),
            /** The server refuses another currency once the goal has contributions. */
            currencyCode: zodValidationCurrencyCode.optional(),
            targetAmount: zodValidationSavingsTargetAmount.optional(),
            targetDate: zodValidationSavingsTargetDate,
            isCompleted: z.boolean().optional(),
        }).strict(),
        zodValidationDeleteSavingsGoal: z.object({
            savingsGoalId: zodValidationSavingsGoalId,
        }),
        zodValidationAddSavingsContribution: z.object({
            savingsGoalId: zodValidationSavingsGoalId,
            /** In the currency of the goal: positive = deposit, negative = withdrawal. */
            amount: zodValidationContributionAmount,
            /** The account the money comes from (deposit) or goes back to (withdrawal). Without it, no balance changes. */
            accountId: zodValidationFinanceAccountId.optional(),
            /** Moved on the account, in its currency and always positive. Only needed when the two currencies differ. */
            accountAmount: zodValidationSavingsAccountAmount.optional(),
            note: zodValidationFinanceNote.optional(),
            contributedAt: zodValidationFinancePastDate,
        }),
        zodValidationDeleteSavingsContribution: z.object({
            savingsContributionId: zodValidationSavingsContributionId,
        }),
    };
};

const defaults = getFinanceSavingsValidation("en");

export const zodValidationListSavingsGoals = defaults.zodValidationListSavingsGoals;
export const zodValidationGetSavingsGoal = defaults.zodValidationGetSavingsGoal;
export const zodValidationCreateSavingsGoal = defaults.zodValidationCreateSavingsGoal;
export const zodValidationUpdateSavingsGoal = defaults.zodValidationUpdateSavingsGoal;
export const zodValidationDeleteSavingsGoal = defaults.zodValidationDeleteSavingsGoal;
export const zodValidationAddSavingsContribution = defaults.zodValidationAddSavingsContribution;
export const zodValidationDeleteSavingsContribution = defaults.zodValidationDeleteSavingsContribution;

export type ZodValidationListSavingsGoals = z.infer<typeof zodValidationListSavingsGoals>;
export type ZodValidationGetSavingsGoal = z.infer<typeof zodValidationGetSavingsGoal>;
export type ZodValidationCreateSavingsGoal = z.infer<typeof zodValidationCreateSavingsGoal>;
export type ZodValidationUpdateSavingsGoal = z.infer<typeof zodValidationUpdateSavingsGoal>;
export type ZodValidationDeleteSavingsGoal = z.infer<typeof zodValidationDeleteSavingsGoal>;
export type ZodValidationAddSavingsContribution = z.infer<typeof zodValidationAddSavingsContribution>;
export type ZodValidationDeleteSavingsContribution = z.infer<typeof zodValidationDeleteSavingsContribution>;
