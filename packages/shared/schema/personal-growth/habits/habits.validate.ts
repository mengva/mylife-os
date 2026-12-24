import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { HABIT_DEFAULT_ICON } from "./habits.constants";
import { getHabitsFieldValidation } from "./habits.variables";

export const getHabitsValidation = (locale?: Locale) => {
    const v = getHabitsFieldValidation(locale);
    const { zodValidationHabitId } = getUuidValidation(locale);

    return {
        zodValidationHabitsOverview: z.object({ today: v.zodValidationHabitToday }),
        zodValidationHabitById: z.object({ id: zodValidationHabitId }),
        zodValidationCreateHabit: z.object({
            name: v.zodValidationHabitName,
            description: v.zodValidationHabitDescription,
            icon: v.zodValidationHabitIcon.default(HABIT_DEFAULT_ICON),
            frequency: v.zodValidationHabitFrequency.default("DAILY"),
            /** Times per week for WEEKLY / CUSTOM habits; DAILY habits always use 1. */
            targetCount: v.zodValidationHabitTarget.default(1),
            startDate: v.zodValidationHabitStartDate,
        }),
        zodValidationSetHabitActive: z.object({ id: zodValidationHabitId, isActive: v.zodValidationHabitActive }),
        zodValidationToggleHabitLog: z.object({
            habitId: zodValidationHabitId,
            date: v.zodValidationHabitDate,
            done: v.zodValidationHabitDone,
        }),
    };
};

const defaults = getHabitsValidation("en");

export const zodValidationHabitsOverview = defaults.zodValidationHabitsOverview;
export const zodValidationHabitById = defaults.zodValidationHabitById;
export const zodValidationCreateHabit = defaults.zodValidationCreateHabit;
export const zodValidationSetHabitActive = defaults.zodValidationSetHabitActive;
export const zodValidationToggleHabitLog = defaults.zodValidationToggleHabitLog;

export type ZodValidationHabitsOverview = z.output<typeof zodValidationHabitsOverview>;
export type ZodValidationHabitById = z.output<typeof zodValidationHabitById>;
export type ZodValidationCreateHabitInput = z.input<typeof zodValidationCreateHabit>;
export type ZodValidationCreateHabit = z.output<typeof zodValidationCreateHabit>;
export type ZodValidationSetHabitActive = z.output<typeof zodValidationSetHabitActive>;
export type ZodValidationToggleHabitLog = z.output<typeof zodValidationToggleHabitLog>;
