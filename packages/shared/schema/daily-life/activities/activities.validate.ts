import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getActivitiesValidation } from "./activities.variables";
import { getUuidValidation } from "../../common/common.variables";
import { ACTIVITY_LIST_MAX_RANGE_DAYS } from "./activities.constants";

const DAY_MS = 24 * 60 * 60 * 1000;

export const getDailyLifeActivityValidation = (locale?: Locale) => {
    const v = getActivitiesValidation(locale);
    const { zodValidationActivityId, zodValidationActivityCategoryId } = getUuidValidation(locale);

    // ---- API request fields (match Prisma `Activity`) ----
    const activityFields = {
        title: v.zodValidationActivityTitle,
        categoryId: zodValidationActivityCategoryId.nullish(),
        description: v.zodValidationActivityNote,
        location: v.zodValidationActivityLocation,
        startAt: v.zodValidationActivityStartAt,
        endAt: v.zodValidationActivityEndAt,
        isAllDay: z.boolean().default(false),
    };

    /**
     * When an end is set it must be after the start. Skipped for all-day
     * activities: the server stores no end for them, so their endAt is ignored.
     */
    const endAfterStart = (value: { startAt: string; endAt?: string | null; isAllDay?: boolean }) =>
        value.isAllDay || !value.endAt || new Date(value.endAt).getTime() > new Date(value.startAt).getTime();
    const endIssue = { message: v.endBeforeStartMessage, path: ["endAt"] };

    return {
        zodValidationListActivities: z
            .object({
                from: v.zodValidationActivityRangeFrom,
                to: v.zodValidationActivityRangeTo,
            })
            .superRefine((value, ctx) => {
                const span = new Date(value.to).getTime() - new Date(value.from).getTime();
                if (span <= 0) {
                    ctx.addIssue({ code: z.ZodIssueCode.custom, message: v.rangeInvalidMessage, path: ["to"] });
                } else if (span > ACTIVITY_LIST_MAX_RANGE_DAYS * DAY_MS) {
                    ctx.addIssue({
                        code: z.ZodIssueCode.custom,
                        message: v.rangeTooLongMessage(ACTIVITY_LIST_MAX_RANGE_DAYS),
                        path: ["to"],
                    });
                }
            }),
        zodValidationActivityById: z.object({ id: zodValidationActivityId }),
        zodValidationCreateActivity: z.object(activityFields).refine(endAfterStart, endIssue),
        zodValidationUpdateActivity: z
            .object({ id: zodValidationActivityId, ...activityFields })
            .refine(endAfterStart, endIssue),
        zodValidationToggleActivity: z.object({
            id: zodValidationActivityId,
            isCompleted: z.boolean(),
        }),
        zodValidationDeleteActivity: z.object({ id: zodValidationActivityId }),

        /**
         * The activity dialog form: a day plus "HH:mm" times. The client turns it
         * into `startAt` / `endAt` in the user's timezone before sending.
         */
        zodValidationActivityForm: z
            .object({
                title: v.zodValidationActivityTitle,
                categoryId: zodValidationActivityCategoryId.or(z.literal("")),
                date: v.zodValidationActivityDay,
                isAllDay: z.boolean(),
                startTime: v.zodValidationActivityStartTime,
                endTime: v.zodValidationActivityEndTime,
                location: v.zodValidationActivityLocation,
                description: v.zodValidationActivityNote,
            })
            .superRefine((value, ctx) => {
                if (value.isAllDay) return;
                if (!value.startTime) {
                    ctx.addIssue({ code: z.ZodIssueCode.custom, message: v.startTimeRequiredMessage, path: ["startTime"] });
                    return;
                }
                if (value.endTime && value.endTime <= value.startTime) {
                    ctx.addIssue({ code: z.ZodIssueCode.custom, message: v.endTimeBeforeStartMessage, path: ["endTime"] });
                }
            }),

        // ---- Activity categories (Prisma `ActivityCategory`) ----
        zodValidationCreateActivityCategory: z.object({
            name: v.zodValidationActivityCategoryName,
            color: v.zodValidationActivityCategoryColor,
        }),

        // ---- Tags (kept for backward compatibility; no tag table yet) ----
        zodValidationAddTagToActivity: z.object({
            activityId: zodValidationActivityId,
            tag: v.zodValidationTag,
        }),
        zodValidationRemoveTagFromActivity: z.object({
            activityId: zodValidationActivityId,
            tag: v.zodValidationTag,
        }),
    };
};

const defaultActivityValidation = getDailyLifeActivityValidation("en");

export const zodValidationListActivities = defaultActivityValidation.zodValidationListActivities;
export const zodValidationActivityById = defaultActivityValidation.zodValidationActivityById;
export const zodValidationCreateActivity = defaultActivityValidation.zodValidationCreateActivity;
export const zodValidationUpdateActivity = defaultActivityValidation.zodValidationUpdateActivity;
export const zodValidationToggleActivity = defaultActivityValidation.zodValidationToggleActivity;
export const zodValidationDeleteActivity = defaultActivityValidation.zodValidationDeleteActivity;
export const zodValidationActivityForm = defaultActivityValidation.zodValidationActivityForm;
export const zodValidationCreateActivityCategory = defaultActivityValidation.zodValidationCreateActivityCategory;
export const zodValidationAddTagToActivity = defaultActivityValidation.zodValidationAddTagToActivity;
export const zodValidationRemoveTagFromActivity = defaultActivityValidation.zodValidationRemoveTagFromActivity;

export type ZodValidationListActivities = z.output<typeof zodValidationListActivities>;
export type ZodValidationActivityById = z.output<typeof zodValidationActivityById>;
export type ZodValidationCreateActivityInput = z.input<typeof zodValidationCreateActivity>;
export type ZodValidationCreateActivity = z.output<typeof zodValidationCreateActivity>;
export type ZodValidationUpdateActivity = z.output<typeof zodValidationUpdateActivity>;
export type ZodValidationToggleActivity = z.output<typeof zodValidationToggleActivity>;
export type ZodValidationDeleteActivity = z.output<typeof zodValidationDeleteActivity>;
export type ZodValidationActivityForm = z.input<typeof zodValidationActivityForm>;
export type ZodValidationCreateActivityCategoryInput = z.input<typeof zodValidationCreateActivityCategory>;
export type ZodValidationCreateActivityCategory = z.output<typeof zodValidationCreateActivityCategory>;
export type ZodValidationAddTagToActivity = z.infer<typeof zodValidationAddTagToActivity>;
export type ZodValidationRemoveTagFromActivity = z.infer<typeof zodValidationRemoveTagFromActivity>;
