import type { Locale } from "../common/common.locale.type";
import { createValidationLocale } from "../common/common.locale.constants";

// Validation text for the finance contacts feature. Shared text (required, too long, note) lives in
// finance.locale.validate.ts; email and phone messages come from the auth rules they reuse.

const en = {} satisfies Record<string, string>;

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {};

const enLabels = {
    contactName: "Name",
    nickname: "Nickname",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    contactName: "ຊື່",
    nickname: "ຊື່ຫຼິ້ນ",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
