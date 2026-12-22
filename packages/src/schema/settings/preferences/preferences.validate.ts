import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getPreferencesFieldValidation } from "./preferences.variables";

export const getSettingsPreferencesValidation = (locale?: Locale) => {
    const v = getPreferencesFieldValidation(locale);

    return {
        /** The whole preferences form is saved at once. */
        zodValidationUpdatePreferences: z.object({
            currencyCode: v.zodValidationPreferenceCurrency,
            locale: v.zodValidationPreferenceLocale,
            timezone: v.zodValidationPreferenceTimezone,
            dateFormat: v.zodValidationPreferenceDateFormat,
            theme: v.zodValidationPreferenceTheme,
            weekStartsOn: v.zodValidationPreferenceWeekStart,
        }),
    };
};

const defaults = getSettingsPreferencesValidation("en");

export const zodValidationUpdatePreferences = defaults.zodValidationUpdatePreferences;

export type ZodValidationUpdatePreferencesInput = z.input<typeof zodValidationUpdatePreferences>;
export type ZodValidationUpdatePreferences = z.output<typeof zodValidationUpdatePreferences>;
