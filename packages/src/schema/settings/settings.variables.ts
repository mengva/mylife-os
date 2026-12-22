import { z } from "zod";
import {
    getSettingsValidationLabel,
    getSettingsValidationMessage,
    type SettingsValidationLabelKey,
    type SettingsValidationMessageKey,
} from "../../locale/settings";
import type { Locale } from "../../locale/common/common.locale.type";
import { buildPastOrTodayDateSchema, zodSanitizeInput } from "../common/common.variables";

// ==========================================
// Field builders shared by profile, preferences, activity history and backup
// ==========================================

const buildSettingsFields = (locale: Locale) => {
    const msg = (key: SettingsValidationMessageKey, params?: Record<string, string | number>) =>
        getSettingsValidationMessage(locale, key, params);
    const lbl = (key: SettingsValidationLabelKey) => getSettingsValidationLabel(locale, key);

    const enumOf = <T extends readonly [string, ...string[]]>(values: T, label: string) =>
        z.enum(values as unknown as [T[number], ...T[number][]], {
            errorMap: () => ({ message: msg("invalidOption", { label }) }),
        });

    /** Trimmed text, no HTML or links (may be empty). */
    const text = (label: string, max: number) =>
        zodSanitizeInput(label, locale)(z.string().trim().max(max, msg("tooLong", { label })));

    /** Optional text: "", null or undefined mean "no value". */
    const optionalText = (label: string, max: number) => text(label, max).nullish();

    /** A YYYY-MM-DD date that is today or earlier; "", null or undefined mean "no date". */
    const optionalPastDate = () =>
        buildPastOrTodayDateSchema({
            required: msg("required", { label: lbl("dateOfBirth") }),
            invalidFormat: msg("invalidDateFormat"),
            inFuture: msg("dateInFuture"),
        })
            .or(z.literal(""))
            .nullish();

    /** An ISO 8601 timestamp (e.g. from Date.toISOString()). */
    const dateTime = (label: string) =>
        z.string().trim().datetime({ offset: true, message: msg("invalidDateTime", { label }) });

    return { msg, lbl, enumOf, text, optionalText, optionalPastDate, dateTime };
};

export type SettingsFields = ReturnType<typeof buildSettingsFields>;

const fieldsCache = new Map<Locale, SettingsFields>();

/** Returns the shared settings field builders for a locale. Built once per locale, then cached. */
export const getSettingsFields = (locale?: Locale): SettingsFields => {
    const resolved = (locale ?? "en") as Locale;
    let fields = fieldsCache.get(resolved);
    if (!fields) {
        fields = buildSettingsFields(resolved);
        fieldsCache.set(resolved, fields);
    }
    return fields;
};
