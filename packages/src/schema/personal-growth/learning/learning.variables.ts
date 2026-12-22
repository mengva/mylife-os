import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getPersonalGrowthFields } from "../personal-growth.variables";
import {
    LEARNING_MAX_MINUTES,
    LEARNING_MIN_MINUTES,
    LEARNING_TITLE_MAX_LENGTH,
    LEARNING_TOPIC_MAX_LENGTH,
    LEARNING_URL_MAX_LENGTH,
} from "./learning.constants";

// ==========================================
// Build learning-record field schemas for a locale
// ==========================================

const buildLearningValidation = (locale: Locale) => {
    const f = getPersonalGrowthFields(locale);
    const urlLabel = f.lbl("learningUrl");

    return {
        zodValidationLearningTitle: f.requiredText(f.lbl("learningTitle"), LEARNING_TITLE_MAX_LENGTH),
        zodValidationLearningTopic: f.optionalText(f.lbl("learningTopic"), LEARNING_TOPIC_MAX_LENGTH),
        zodValidationLearningNotes: f.optionalText(f.lbl("learningNotes"), 2000),
        zodValidationLearningMinutes: f.integerInRange(f.lbl("learningMinutes"), LEARNING_MIN_MINUTES, LEARNING_MAX_MINUTES),
        zodValidationLearningDate: f.pastOrTodayDate(f.lbl("learningDate")),
        /** Optional http(s) link. Not run through the "no links" text check on purpose. */
        zodValidationLearningUrl: z
            .string()
            .trim()
            .max(LEARNING_URL_MAX_LENGTH, f.msg("tooLong", { label: urlLabel }))
            .refine((value) => value === "" || /^https?:\/\/[^\s<>"]+$/i.test(value), f.msg("invalidUrl"))
            .nullish(),
        zodValidationLearningSearch: f.zodValidationPersonalGrowthSearch,
        zodValidationLearningToday: f.zodValidationPersonalGrowthToday,
    };
};

export type LearningFieldValidation = ReturnType<typeof buildLearningValidation>;

const learningValidationCache = new Map<Locale, LearningFieldValidation>();

/** Returns the learning-record field schemas for a locale. Built once per locale, then cached. */
export const getLearningFieldValidation = (locale?: Locale): LearningFieldValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = learningValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildLearningValidation(resolved);
        learningValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// Backward-compatible exports (English)
const defaultSchemas = getLearningFieldValidation("en");

export const zodValidationLearningTitle = defaultSchemas.zodValidationLearningTitle;
export const zodValidationLearningMinutes = defaultSchemas.zodValidationLearningMinutes;
