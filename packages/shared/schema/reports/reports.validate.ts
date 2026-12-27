import { z } from "zod";
import type { Locale } from "../../locale/common/common.locale.type";
import { getDashboardFieldValidation } from "../dashboard/dashboard.variables";
import { getAccountsValidation } from "../finance/accounts/accounts.variables";
import { getReportsFieldValidation } from "./reports.variables";

export const getReportsValidation = (locale?: Locale) => {
    const { zodValidationReportPeriod } = getReportsFieldValidation(locale);
    const { zodValidationCurrencyCode } = getAccountsValidation(locale);
    const { zodValidationDashboardTimezoneOffset } = getDashboardFieldValidation(locale);

    return {
        zodValidationReportSummary: z.object({
            period: zodValidationReportPeriod.default("month"),
            /** Currency of the finance report; the one in the user's preferences when it is not sent. */
            currencyCode: zodValidationCurrencyCode.optional(),
            /** Minutes, as returned by `Date.getTimezoneOffset()`; decides the user's "today" and current month. UTC when left out. */
            timezoneOffset: zodValidationDashboardTimezoneOffset.optional(),
        }),
    };
};

const defaults = getReportsValidation("en");

export const zodValidationReportSummary = defaults.zodValidationReportSummary;

export type ZodValidationReportSummaryInput = z.input<typeof zodValidationReportSummary>;
export type ZodValidationReportSummary = z.output<typeof zodValidationReportSummary>;
