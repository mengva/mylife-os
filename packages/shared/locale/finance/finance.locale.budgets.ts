import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the finance budgets feature. Shared amount/date/note text lives in finance.locale.validate.ts.

const en = {
    ratiosMustTotal100: "Needs, wants and savings must add up to 100%",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    ratiosMustTotal100: "ຈຳເປັນ, ຢາກໄດ້ ແລະ ເງິນອອມ ລວມກັນຕ້ອງເທົ່າກັບ 100%",
};

const enLabels = {
    month: "Month",
    year: "Year",
    plannedIncome: "Planned income",
    needsRatio: "Needs ratio",
    wantsRatio: "Wants ratio",
    savingsRatio: "Savings ratio",
    plannedAmount: "Planned amount",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    month: "ເດືອນ",
    year: "ປີ",
    plannedIncome: "ລາຍຮັບທີ່ວາງແຜນ",
    needsRatio: "ສັດສ່ວນຈຳເປັນ",
    wantsRatio: "ສັດສ່ວນຢາກໄດ້",
    savingsRatio: "ສັດສ່ວນເງິນອອມ",
    plannedAmount: "ຈຳນວນທີ່ວາງແຜນ",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
