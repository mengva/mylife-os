import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the listening history feature (en + lo + th + zh).
// Search, page, page size and status reuse the music library text.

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
    range: "Period",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    range: "ຊ່ວງເວລາ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    range: "ช่วงเวลา",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    range: "时间段",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
