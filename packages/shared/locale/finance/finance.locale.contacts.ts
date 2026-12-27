import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the finance contacts feature. Shared text (required, too long, note) lives in
// finance.locale.validate.ts; email and phone messages come from the auth rules they reuse.

const en = {} satisfies Record<string, string>;

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {};

const th: Record<ValidationMessageKey, string> = {};

const zh: Record<ValidationMessageKey, string> = {};

const enLabels = {
    contactName: "Name",
    nickname: "Nickname",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    contactName: "ຊື່",
    nickname: "ຊື່ຫຼິ້ນ",
};

const thLabels: Record<ValidationLabelKey, string> = {
    contactName: "ชื่อ",
    nickname: "ชื่อเล่น",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    contactName: "姓名",
    nickname: "昵称",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
