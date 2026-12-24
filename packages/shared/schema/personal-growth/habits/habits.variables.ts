import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getPersonalGrowthFields } from "../personal-growth.variables";
import {
    HABIT_FREQUENCIES,
    HABIT_ICONS,
    HABIT_NAME_MAX_LENGTH,
    HABIT_TARGET_MAX,
    HABIT_TARGET_MIN,
} from "./habits.constants";

// ==========================================
// Build habit field schemas for a locale
// ==========================================

const buildHabitsValidation = (locale: Locale) => {
    const f = getPersonalGrowthFields(locale);

    return {
        zodValidationHabitName: f.requiredText(f.lbl("habitName"), HABIT_NAME_MAX_LENGTH),
        zodValidationHabitDescription: f.zodValidationPersonalGrowthDescription,
        zodValidationHabitFrequency: f.enumOf(HABIT_FREQUENCIES, f.lbl("habitFrequency")),
        zodValidationHabitIcon: f.enumOf(HABIT_ICONS, f.lbl("habitIcon")),
        zodValidationHabitTarget: f.integerInRange(f.lbl("habitTarget"), HABIT_TARGET_MIN, HABIT_TARGET_MAX),
        zodValidationHabitDate: f.pastOrTodayDate(f.lbl("habitDate")),
        zodValidationHabitStartDate: f.pastOrTodayDate(f.lbl("startDate")),
        zodValidationHabitDone: z.boolean({ required_error: f.msg("required", { label: f.lbl("habitDone") }) }),
        zodValidationHabitActive: z.boolean({ required_error: f.msg("required", { label: f.lbl("habitActive") }) }),
        zodValidationHabitToday: f.zodValidationPersonalGrowthToday,
    };
};

export type HabitsFieldValidation = ReturnType<typeof buildHabitsValidation>;

const habitsValidationCache = new Map<Locale, HabitsFieldValidation>();

/** Returns the habit field schemas for a locale. Built once per locale, then cached. */
export const getHabitsFieldValidation = (locale?: Locale): HabitsFieldValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = habitsValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildHabitsValidation(resolved);
        habitsValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// Backward-compatible exports (English)
const defaultSchemas = getHabitsFieldValidation("en");

export const zodValidationHabitName = defaultSchemas.zodValidationHabitName;
export const zodValidationHabitFrequency = defaultSchemas.zodValidationHabitFrequency;
export const zodValidationHabitIcon = defaultSchemas.zodValidationHabitIcon;
