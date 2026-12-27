import { z } from "zod";
import { getDashboardValidationMessage, type DashboardValidationMessageKey } from "../../locale/dashboard";
import type { Locale } from "../../locale/common/common.locale.type";
import { getAccountsValidation } from "../finance/accounts/accounts.variables";
import { DASHBOARD_MAX_RANGE_DAYS, dashboardRangeDays } from "./dashboard.constants";
import { getDashboardFieldValidation } from "./dashboard.variables";

export const getDashboardValidation = (locale?: Locale) => {
    const { zodValidationDashboardStartDate, zodValidationDashboardEndDate, zodValidationDashboardTimezoneOffset } =
        getDashboardFieldValidation(locale);
    const { zodValidationCurrencyCode } = getAccountsValidation(locale);
    const msg = (key: DashboardValidationMessageKey, params?: Record<string, string | number>) =>
        getDashboardValidationMessage(locale ?? "en", key, params);

    return {
        /** Period shown on the dashboard. Dates are inclusive; both come out as "YYYY-MM-DD". */
        zodValidationDashboardSummary: z
            .object({
                startDate: zodValidationDashboardStartDate,
                endDate: zodValidationDashboardEndDate,
                timezoneOffset: zodValidationDashboardTimezoneOffset.default(0),
                /** Currency of the totals and charts; the one in the user's preferences when it is not sent. */
                currencyCode: zodValidationCurrencyCode.optional(),
            })
            .superRefine((value, ctx) => {
                if (value.startDate > value.endDate) {
                    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["endDate"], message: msg("dateRangeInvalid") });
                    return;
                }
                if (dashboardRangeDays(value.startDate, value.endDate) > DASHBOARD_MAX_RANGE_DAYS) {
                    ctx.addIssue({
                        code: z.ZodIssueCode.custom,
                        path: ["endDate"],
                        message: msg("rangeTooLong", { max: DASHBOARD_MAX_RANGE_DAYS }),
                    });
                }
            }),
    };
};

const defaults = getDashboardValidation("en");

export const zodValidationDashboardSummary = defaults.zodValidationDashboardSummary;

export type ZodValidationDashboardSummaryInput = z.input<typeof zodValidationDashboardSummary>;
export type ZodValidationDashboardSummary = z.output<typeof zodValidationDashboardSummary>;
