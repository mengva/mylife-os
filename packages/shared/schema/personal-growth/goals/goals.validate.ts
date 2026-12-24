import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getGoalsFieldValidation } from "./goals.variables";

export const getGoalsValidation = (locale?: Locale) => {
    const v = getGoalsFieldValidation(locale);
    const { zodValidationGoalId } = getUuidValidation(locale);

    const goalFields = {
        title: v.zodValidationGoalTitle,
        description: v.zodValidationGoalDescription,
        status: v.zodValidationGoalStatus.default("NOT_STARTED"),
        startDate: v.zodValidationGoalStartDate,
        targetDate: v.zodValidationGoalTargetDate,
        progress: v.zodValidationGoalProgress.default(0),
    };

    /** Both dates set: the start must not be after the target. */
    const datesInOrder = (value: { startDate?: string | null; targetDate?: string | null }) =>
        !value.startDate || !value.targetDate || value.startDate <= value.targetDate;
    const dateIssue = { message: v.dateRangeMessage, path: ["targetDate"] };

    return {
        zodValidationListGoals: z.object({
            status: v.zodValidationGoalStatus.optional(),
            search: v.zodValidationGoalSearch.optional(),
        }),
        zodValidationGoalById: z.object({ id: zodValidationGoalId }),
        zodValidationCreateGoal: z.object(goalFields).refine(datesInOrder, dateIssue),
        zodValidationUpdateGoal: z.object({ id: zodValidationGoalId, ...goalFields }).refine(datesInOrder, dateIssue),
        zodValidationUpdateGoalProgress: z.object({
            id: zodValidationGoalId,
            progress: v.zodValidationGoalProgress,
            note: v.zodValidationGoalNote,
        }),
    };
};

const defaults = getGoalsValidation("en");

export const zodValidationListGoals = defaults.zodValidationListGoals;
export const zodValidationGoalById = defaults.zodValidationGoalById;
export const zodValidationCreateGoal = defaults.zodValidationCreateGoal;
export const zodValidationUpdateGoal = defaults.zodValidationUpdateGoal;
export const zodValidationUpdateGoalProgress = defaults.zodValidationUpdateGoalProgress;

export type ZodValidationListGoals = z.output<typeof zodValidationListGoals>;
export type ZodValidationGoalById = z.output<typeof zodValidationGoalById>;
export type ZodValidationCreateGoalInput = z.input<typeof zodValidationCreateGoal>;
export type ZodValidationCreateGoal = z.output<typeof zodValidationCreateGoal>;
export type ZodValidationUpdateGoal = z.output<typeof zodValidationUpdateGoal>;
export type ZodValidationUpdateGoalProgress = z.output<typeof zodValidationUpdateGoalProgress>;
