import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getLearningFieldValidation } from "./learning.variables";

export const getLearningValidation = (locale?: Locale) => {
    const v = getLearningFieldValidation(locale);
    const { zodValidationLearningRecordId } = getUuidValidation(locale);

    const zodValidationCreateLearning = z.object({
        title: v.zodValidationLearningTitle,
        topic: v.zodValidationLearningTopic,
        durationMinutes: v.zodValidationLearningMinutes,
        learnedAt: v.zodValidationLearningDate,
        resourceUrl: v.zodValidationLearningUrl,
        description: v.zodValidationLearningNotes,
    });

    return {
        zodValidationListLearning: z.object({
            /** Exact topic; "" picks records without a topic. */
            topic: v.zodValidationLearningTopic,
            search: v.zodValidationLearningSearch.optional(),
        }),
        zodValidationLearningOverview: z.object({ today: v.zodValidationLearningToday }),
        zodValidationLearningById: z.object({ id: zodValidationLearningRecordId }),
        zodValidationCreateLearning,
        /** Every field is sent; an empty topic, link or note is removed from the record. */
        zodValidationUpdateLearning: zodValidationCreateLearning.extend({ id: zodValidationLearningRecordId }),
    };
};

const defaults = getLearningValidation("en");

export const zodValidationListLearning = defaults.zodValidationListLearning;
export const zodValidationLearningOverview = defaults.zodValidationLearningOverview;
export const zodValidationLearningById = defaults.zodValidationLearningById;
export const zodValidationCreateLearning = defaults.zodValidationCreateLearning;
export const zodValidationUpdateLearning = defaults.zodValidationUpdateLearning;

export type ZodValidationListLearningInput = z.input<typeof zodValidationListLearning>;
export type ZodValidationListLearning = z.output<typeof zodValidationListLearning>;
export type ZodValidationLearningOverview = z.output<typeof zodValidationLearningOverview>;
export type ZodValidationLearningById = z.output<typeof zodValidationLearningById>;
export type ZodValidationCreateLearningInput = z.input<typeof zodValidationCreateLearning>;
export type ZodValidationCreateLearning = z.output<typeof zodValidationCreateLearning>;
export type ZodValidationUpdateLearning = z.output<typeof zodValidationUpdateLearning>;
