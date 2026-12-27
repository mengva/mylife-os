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

const th: Record<ValidationMessageKey, string> = {
    ratiosMustTotal100: "จำเป็น อยากได้ และเงินออม รวมกันต้องเท่ากับ 100%",
};

const zh: Record<ValidationMessageKey, string> = {
    ratiosMustTotal100: "必要、想要和储蓄的总和必须为 100%",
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

const thLabels: Record<ValidationLabelKey, string> = {
    month: "เดือน",
    year: "ปี",
    plannedIncome: "รายรับที่วางแผน",
    needsRatio: "สัดส่วนจำเป็น",
    wantsRatio: "สัดส่วนอยากได้",
    savingsRatio: "สัดส่วนเงินออม",
    plannedAmount: "จำนวนที่วางแผน",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    month: "月份",
    year: "年份",
    plannedIncome: "计划收入",
    needsRatio: "必要比例",
    wantsRatio: "想要比例",
    savingsRatio: "储蓄比例",
    plannedAmount: "计划金额",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
