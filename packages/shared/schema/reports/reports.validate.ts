import { z } from "zod";
import type { Locale } from "../../locale/common/common.locale.type";
import { getAccountsValidation } from "../finance/accounts/accounts.variables";
import { getReportsFieldValidation } from "./reports.variables";

export const getReportsValidation = (locale?: Locale) => {
    const { zodValidationReportPeriod } = getReportsFieldValidation(locale);
    const { zodValidationCurrencyCode } = getAccountsValidation(locale);

    return {
        zodValidationReportSummary: z.object({
            period: zodValidationReportPeriod.default("month"),
            /** Currency of the finance report; the one in the user's preferences when it is not sent. */
            currencyCode: zodValidationCurrencyCode.optional(),
        }),
    };
};

const defaults = getReportsValidation("en");

export const zodValidationReportSummary = defaults.zodValidationReportSummary;

export type ZodValidationReportSummaryInput = z.input<typeof zodValidationReportSummary>;
export type ZodValidationReportSummary = z.output<typeof zodValidationReportSummary>;
