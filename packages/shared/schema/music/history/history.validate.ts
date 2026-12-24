import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getDashboardFieldValidation } from "../../dashboard/dashboard.variables";
import { getLibraryValidation } from "../library/library.variables";
import { getHistoryValidation } from "./history.variables";

export const getMusicHistoryValidation = (locale?: Locale) => {
    const { zodValidationHistoryRange } = getHistoryValidation(locale);
    const {
        zodValidationLibrarySearch,
        zodValidationLibraryPage,
        zodValidationListeningHistoryLimit,
        zodValidationListenEndStatus,
    } = getLibraryValidation(locale);
    const { zodValidationDashboardTimezoneOffset } = getDashboardFieldValidation(locale);
    const { zodValidationListeningHistoryId } = getUuidValidation(locale);

    /** The same filter drives the list and the summary, so both always describe the same listens. */
    const zodValidationHistoryFilter = z.object({
        range: zodValidationHistoryRange.default("ALL"),
        status: zodValidationListenEndStatus.optional(),
        search: zodValidationLibrarySearch.optional(),
        /** Minutes, as returned by `Date.getTimezoneOffset()`; decides when the user's "today" starts. */
        timezoneOffset: zodValidationDashboardTimezoneOffset.default(0),
    });

    return {
        zodValidationHistorySummary: zodValidationHistoryFilter,
        zodValidationListHistory: zodValidationHistoryFilter.extend({
            page: zodValidationLibraryPage,
            limit: zodValidationListeningHistoryLimit,
        }),
        zodValidationHistoryById: z.object({
            id: zodValidationListeningHistoryId,
        }),
    };
};

const defaults = getMusicHistoryValidation("en");

export const zodValidationHistorySummary = defaults.zodValidationHistorySummary;
export const zodValidationListHistory = defaults.zodValidationListHistory;
export const zodValidationHistoryById = defaults.zodValidationHistoryById;

export type ZodValidationHistorySummaryInput = z.input<typeof zodValidationHistorySummary>;
export type ZodValidationHistorySummary = z.output<typeof zodValidationHistorySummary>;
export type ZodValidationListHistoryInput = z.input<typeof zodValidationListHistory>;
export type ZodValidationListHistory = z.output<typeof zodValidationListHistory>;
export type ZodValidationHistoryById = z.infer<typeof zodValidationHistoryById>;
