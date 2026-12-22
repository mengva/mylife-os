import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getBudgetsValidation } from "./budgets.variables";

export const getFinanceBudgetsValidation = (locale?: Locale) => {
    const {
        zodValidationBudgetMonth,
        zodValidationBudgetYear,
        zodValidationPlannedIncome,
        zodValidationNeedsRatio,
        zodValidationWantsRatio,
        zodValidationSavingsRatio,
        zodValidationPlannedAmount,
        ratiosMustTotal100Message,
    } = getBudgetsValidation(locale);
    const { zodValidationMonthlyBudgetId, zodValidationCategoryId, zodValidationCategoryBudgetId } =
        getUuidValidation(locale);

    const period = { month: zodValidationBudgetMonth, year: zodValidationBudgetYear };

    return {
        zodValidationGetBudget: z.object(period),
        zodValidationUpsertBudget: z.object({
            ...period,
            plannedIncomeAmount: zodValidationPlannedIncome,
            needsRatio: zodValidationNeedsRatio,
            wantsRatio: zodValidationWantsRatio,
            savingsRatio: zodValidationSavingsRatio,
        }).refine((data) => data.needsRatio + data.wantsRatio + data.savingsRatio === 100, {
            message: ratiosMustTotal100Message,
            path: ["savingsRatio"],
        }),
        zodValidationSetCategoryBudget: z.object({
            monthlyBudgetId: zodValidationMonthlyBudgetId,
            categoryId: zodValidationCategoryId,
            plannedAmount: zodValidationPlannedAmount,
        }),
        zodValidationDeleteCategoryBudget: z.object({
            categoryBudgetId: zodValidationCategoryBudgetId,
        }),
    };
};

const defaults = getFinanceBudgetsValidation("en");

export const zodValidationGetBudget = defaults.zodValidationGetBudget;
export const zodValidationUpsertBudget = defaults.zodValidationUpsertBudget;
export const zodValidationSetCategoryBudget = defaults.zodValidationSetCategoryBudget;
export const zodValidationDeleteCategoryBudget = defaults.zodValidationDeleteCategoryBudget;

export type ZodValidationGetBudget = z.infer<typeof zodValidationGetBudget>;
export type ZodValidationUpsertBudget = z.infer<typeof zodValidationUpsertBudget>;
export type ZodValidationSetCategoryBudget = z.infer<typeof zodValidationSetCategoryBudget>;
export type ZodValidationDeleteCategoryBudget = z.infer<typeof zodValidationDeleteCategoryBudget>;
