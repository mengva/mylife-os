import type { Locale } from "../../../locale/common/common.locale.type";
import { getPersonalGrowthFields } from "../personal-growth.variables";
import {
    GOAL_NOTE_MAX_LENGTH,
    GOAL_PROGRESS_MAX,
    GOAL_PROGRESS_MIN,
    GOAL_STATUSES,
    GOAL_TITLE_MAX_LENGTH,
} from "./goals.constants";

// ==========================================
// Build goal field schemas for a locale
// ==========================================

const buildGoalsValidation = (locale: Locale) => {
    const f = getPersonalGrowthFields(locale);

    return {
        zodValidationGoalTitle: f.requiredText(f.lbl("goalTitle"), GOAL_TITLE_MAX_LENGTH),
        zodValidationGoalDescription: f.zodValidationPersonalGrowthDescription,
        zodValidationGoalStatus: f.enumOf(GOAL_STATUSES, f.lbl("goalStatus")),
        zodValidationGoalStartDate: f.optionalDate(f.lbl("startDate")),
        zodValidationGoalTargetDate: f.optionalDate(f.lbl("targetDate")),
        zodValidationGoalProgress: f.integerInRange(f.lbl("progress"), GOAL_PROGRESS_MIN, GOAL_PROGRESS_MAX),
        zodValidationGoalNote: f.optionalText(f.lbl("progressNote"), GOAL_NOTE_MAX_LENGTH),
        zodValidationGoalSearch: f.zodValidationPersonalGrowthSearch,
        dateRangeMessage: f.msg("dateRangeInvalid"),
    };
};

export type GoalsFieldValidation = ReturnType<typeof buildGoalsValidation>;

const goalsValidationCache = new Map<Locale, GoalsFieldValidation>();

/** Returns the goal field schemas for a locale. Built once per locale, then cached. */
export const getGoalsFieldValidation = (locale?: Locale): GoalsFieldValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = goalsValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildGoalsValidation(resolved);
        goalsValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// Backward-compatible exports (English)
const defaultSchemas = getGoalsFieldValidation("en");

export const zodValidationGoalTitle = defaultSchemas.zodValidationGoalTitle;
export const zodValidationGoalStatus = defaultSchemas.zodValidationGoalStatus;
export const zodValidationGoalProgress = defaultSchemas.zodValidationGoalProgress;
