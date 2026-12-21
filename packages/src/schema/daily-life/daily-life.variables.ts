import type { Locale } from "../../locale/common/common.locale.type";
import { getActivitiesValidation } from "./activities/activities.variables";
import { getJournalValidation } from "./journal/journal.variables";

/**
 * Backward-compatible: all daily-life field schemas (activities + journal) for a locale.
 * Prefer getActivitiesValidation / getJournalValidation in new code.
 */
export const getDailyLifeValidation = (locale?: Locale) => ({
    ...getActivitiesValidation(locale),
    ...getJournalValidation(locale),
});
