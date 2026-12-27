import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the reports module (en + lo + th + zh).

const en = {
    invalidOption: "Choose a valid {label}",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    invalidOption: "ກະລຸນາເລືອກ {label} ທີ່ຖືກຕ້ອງ",
};

const th: Record<ValidationMessageKey, string> = {
    invalidOption: "กรุณาเลือก{label}ให้ถูกต้อง",
};

const zh: Record<ValidationMessageKey, string> = {
    invalidOption: "请选择有效的{label}",
};

const enLabels = {
    period: "Report period",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    period: "ໄລຍະເວລາລາຍງານ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    period: "ช่วงเวลารายงาน",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    period: "报告周期",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
