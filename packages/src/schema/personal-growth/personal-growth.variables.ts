import { z } from "zod";
import {
    getPersonalGrowthValidationLabel,
    getPersonalGrowthValidationMessage,
    type PersonalGrowthValidationLabelKey,
    type PersonalGrowthValidationMessageKey,
} from "../../locale/personal-growth";
import type { Locale } from "../../locale/common/common.locale.type";
import { buildPastOrTodayDateSchema, zodSanitizeInput } from "../common/common.variables";
import {
    PERSONAL_GROWTH_DESCRIPTION_MAX_LENGTH,
    PERSONAL_GROWTH_SEARCH_MAX_LENGTH,
} from "./personal-growth.constants";

/** True for a real calendar date written as YYYY-MM-DD. */
export const isValidDateOnly = (value: string): boolean => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

// ==========================================
// Field builders shared by goals, habits and learning
// ==========================================

const buildPersonalGrowthFields = (locale: Locale) => {
    const msg = (key: PersonalGrowthValidationMessageKey, params?: Record<string, string | number>) =>
        getPersonalGrowthValidationMessage(locale, key, params);
    const lbl = (key: PersonalGrowthValidationLabelKey) => getPersonalGrowthValidationLabel(locale, key);

    const enumOf = <T extends readonly [string, ...string[]]>(values: T, label: string) =>
        z.enum(values as unknown as [T[number], ...T[number][]], {
            errorMap: () => ({ message: msg("invalidOption", { label }) }),
        });

    /** Required trimmed text, no HTML or links. */
    const requiredText = (label: string, max: number) =>
        zodSanitizeInput(label, locale)(
            z.string({ required_error: msg("required", { label }) })
                .trim()
                .min(1, msg("required", { label }))
                .max(max, msg("tooLong", { label }))
        );

    /** Optional trimmed text, no HTML or links. Empty string, null or undefined mean "no value". */
    const optionalText = (label: string, max: number) =>
        zodSanitizeInput(label, locale)(z.string().trim().max(max, msg("tooLong", { label }))).nullish();

    /** Any real calendar date in YYYY-MM-DD form. */
    const anyDate = (label: string) =>
        z.string({ required_error: msg("required", { label }) })
            .trim()
            .min(1, msg("required", { label }))
            .refine(isValidDateOnly, msg("invalidDateFormat"));

    /** Optional date: a real date, "", null or undefined ("" and null mean "no date"). */
    const optionalDate = (label: string) => anyDate(label).or(z.literal("")).nullish();

    /** A date that is today or earlier (one day of timezone slack). */
    const pastOrTodayDate = (label: string) =>
        buildPastOrTodayDateSchema({
            required: msg("required", { label }),
            invalidFormat: msg("invalidDateFormat"),
            inFuture: msg("dateInFuture"),
        });

    const integerInRange = (label: string, min: number, max: number) =>
        z.number({
            required_error: msg("required", { label }),
            invalid_type_error: msg("mustBeNumber", { label }),
        })
            .int(msg("mustBeInteger", { label }))
            .min(min, msg("outOfRange", { label, min, max }))
            .max(max, msg("outOfRange", { label, min, max }));

    return {
        msg,
        lbl,
        enumOf,
        requiredText,
        optionalText,
        anyDate,
        optionalDate,
        pastOrTodayDate,
        integerInRange,
        zodValidationPersonalGrowthSearch: zodSanitizeInput(lbl("search"), locale)(
            z.string().trim().max(PERSONAL_GROWTH_SEARCH_MAX_LENGTH, msg("tooLong", { label: lbl("search") }))
        ),
        zodValidationPersonalGrowthDescription: optionalText(lbl("description"), PERSONAL_GROWTH_DESCRIPTION_MAX_LENGTH),
        /** The client's local date; used to line up days, weeks and streaks with the user's calendar. */
        zodValidationPersonalGrowthToday: pastOrTodayDate(lbl("today")),
    };
};

export type PersonalGrowthFields = ReturnType<typeof buildPersonalGrowthFields>;

const fieldsCache = new Map<Locale, PersonalGrowthFields>();

/** Returns the shared personal-growth field builders for a locale. Built once per locale, then cached. */
export const getPersonalGrowthFields = (locale?: Locale): PersonalGrowthFields => {
    const resolved = (locale ?? "en") as Locale;
    let fields = fieldsCache.get(resolved);
    if (!fields) {
        fields = buildPersonalGrowthFields(resolved);
        fieldsCache.set(resolved, fields);
    }
    return fields;
};
