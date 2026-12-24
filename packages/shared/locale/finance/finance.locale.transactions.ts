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

const enLabels = {
    sharedWith: "Shared with",
    totalBillAmount: "Total bill",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    sharedWith: "ແບ່ງຈ່າຍກັບ",
    totalBillAmount: "ຍອດບິນທັງໝົດ",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
