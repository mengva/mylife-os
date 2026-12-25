import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getAccountsValidation } from "../accounts/accounts.variables";

export const getFinanceOverviewValidation = (locale?: Locale) => {
    const { zodValidationCurrencyCode } = getAccountsValidation(locale);

    return {
        /** Currency of the month's totals; the one in the user's preferences when it is not sent. */
        zodValidationFinanceOverview: z.object({ currencyCode: zodValidationCurrencyCode.optional() }),
    };
};

const defaults = getFinanceOverviewValidation("en");

export const zodValidationFinanceOverview = defaults.zodValidationFinanceOverview;

export type ZodValidationFinanceOverview = z.infer<typeof zodValidationFinanceOverview>;
