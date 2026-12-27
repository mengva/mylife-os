import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the finance transactions feature. Shared amount/date/note text lives in finance.locale.validate.ts.

const en = {
    billLessThanAmount: "The total bill cannot be less than your share",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    billLessThanAmount: "ຍອດບິນທັງໝົດຕ້ອງບໍ່ໜ້ອຍກວ່າສ່ວນຂອງທ່ານ",
};

const th: Record<ValidationMessageKey, string> = {
    billLessThanAmount: "ยอดบิลทั้งหมดต้องไม่น้อยกว่าส่วนของคุณ",
};

const zh: Record<ValidationMessageKey, string> = {
    billLessThanAmount: "账单总额不能少于您的份额",
};

const enLabels = {
    sharedWith: "Shared with",
    totalBillAmount: "Total bill",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    sharedWith: "ແບ່ງຈ່າຍກັບ",
    totalBillAmount: "ຍອດບິນທັງໝົດ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    sharedWith: "หารกับ",
    totalBillAmount: "ยอดบิลทั้งหมด",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    sharedWith: "分摊对象",
    totalBillAmount: "账单总额",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
