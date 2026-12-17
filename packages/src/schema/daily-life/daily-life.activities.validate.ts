import { z } from "zod";
import type { Locale } from "../../locale/locale.type";
import { getDailyLifeValidation } from "./daily-life.variables";
import { zodValidationActivityId } from "../schema.uuid";

export const getDailyLifeActivityValidation = (locale?: Locale) => {
    const {
        zodValidationActivityName,
        zodValidationActivityDescription,
        zodValidationActivityDate,
        zodValidationActivityCategory,
        zodValidationTag,
    } = getDailyLifeValidation(locale);

    return {
        zodValidationCreateActivity: z.object({
            name: zodValidationActivityName,
            description: zodValidationActivityDescription,
            date: zodValidationActivityDate,
            category: zodValidationActivityCategory,
        }),
        zodValidationUpdateActivity: z.object({
            name: zodValidationActivityName.optional(),
            description: zodValidationActivityDescription,
            date: zodValidationActivityDate.optional(),
            category: zodValidationActivityCategory.optional(),
        }).strict(),
        zodValidationDeleteActivity: z.object({
            activityId: zodValidationActivityId,
        }),
        zodValidationAddTagToActivity: z.object({
            activityId: zodValidationActivityId,
            tag: zodValidationTag,
        }),
        zodValidationRemoveTagFromActivity: z.object({
            activityId: zodValidationActivityId,
            tag: zodValidationTag,
        }),
    };
};

const defaultActivityValidation = getDailyLifeActivityValidation("en");

export const zodValidationCreateActivity = defaultActivityValidation.zodValidationCreateActivity;
export const zodValidationUpdateActivity = defaultActivityValidation.zodValidationUpdateActivity;
export const zodValidationDeleteActivity = defaultActivityValidation.zodValidationDeleteActivity;
export const zodValidationAddTagToActivity = defaultActivityValidation.zodValidationAddTagToActivity;
export const zodValidationRemoveTagFromActivity = defaultActivityValidation.zodValidationRemoveTagFromActivity;

export type ZodValidationCreateActivity = z.infer<typeof zodValidationCreateActivity>;
export type ZodValidationUpdateActivity = z.infer<typeof zodValidationUpdateActivity>;
export type ZodValidationDeleteActivity = z.infer<typeof zodValidationDeleteActivity>;
export type ZodValidationAddTagToActivity = z.infer<typeof zodValidationAddTagToActivity>;
export type ZodValidationRemoveTagFromActivity = z.infer<typeof zodValidationRemoveTagFromActivity>;