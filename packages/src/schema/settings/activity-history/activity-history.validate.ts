import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getFileValidation } from "../../common/common.validate";
import { getActivityHistoryFieldValidation } from "./activity-history.variables";

export const getSettingsActivityHistoryValidation = (locale?: Locale) => {
    const v = getActivityHistoryFieldValidation(locale);
    const { zodValidationFilter } = getFileValidation(locale);
    const { zodValidationAuditLogId } = getUuidValidation(locale);

    return {
        zodValidationListActivityHistory: zodValidationFilter
            .extend({
                search: v.zodValidationActivityHistorySearch.optional(),
                action: v.zodValidationActivityHistoryAction.optional(),
                entity: v.zodValidationActivityHistoryEntity.optional(),
                from: v.zodValidationActivityHistoryFrom.optional(),
                to: v.zodValidationActivityHistoryTo.optional(),
            })
            .refine((value) => !value.from || !value.to || new Date(value.from) <= new Date(value.to), {
                message: v.dateRangeMessage,
                path: ["to"],
            }),
        zodValidationActivityHistoryById: z.object({ id: zodValidationAuditLogId }),
    };
};

const defaults = getSettingsActivityHistoryValidation("en");

export const zodValidationListActivityHistory = defaults.zodValidationListActivityHistory;
export const zodValidationActivityHistoryById = defaults.zodValidationActivityHistoryById;

export type ZodValidationListActivityHistoryInput = z.input<typeof zodValidationListActivityHistory>;
export type ZodValidationListActivityHistory = z.output<typeof zodValidationListActivityHistory>;
export type ZodValidationActivityHistoryById = z.output<typeof zodValidationActivityHistoryById>;
