import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the song versions feature (lyrics reuse the songwriting text) (en + lo + th + zh).

const en = {
    tooLong: "{label} must be at most {max} characters",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    tooLong: "{label} ຕ້ອງບໍ່ເກີນ {max} ຕົວອັກສອນ",
};

const th: Record<ValidationMessageKey, string> = {
    tooLong: "{label}ต้องไม่เกิน {max} ตัวอักษร",
};

const zh: Record<ValidationMessageKey, string> = {
    tooLong: "{label}不能超过 {max} 个字符",
};

const enLabels = {
    versionNote: "Note",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    versionNote: "ໝາຍເຫດ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    versionNote: "หมายเหตุ",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    versionNote: "备注",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
