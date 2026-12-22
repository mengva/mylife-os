import { z } from "zod";
import type { Locale } from "../../locale/common/common.locale.type";
import { getReportsFieldValidation } from "./reports.variables";

export const getReportsValidation = (locale?: Locale) => {
    const { zodValidationReportPeriod } = getReportsFieldValidation(locale);

    return {
        zodValidationReportSummary: z.object({
            period: zodValidationReportPeriod.default("month"),
        }),
    };
};

const defaults = getReportsValidation("en");

export const zodValidationReportSummary = defaults.zodValidationReportSummary;

export type ZodValidationReportSummaryInput = z.input<typeof zodValidationReportSummary>;
export type ZodValidationReportSummary = z.output<typeof zodValidationReportSummary>;
