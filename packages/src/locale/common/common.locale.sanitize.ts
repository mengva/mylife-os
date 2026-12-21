import type { Locale } from "./common.locale.type";
import {
    createValidationLocale,
    type ValidationMessageParams,
} from "./common.locale.constants";

const en = {
    noHtmlTags: "{label} cannot contain HTML tags (<, >).",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    noHtmlTags: "{label} ຕ້ອງບໍ່ມີແທັກ HTML (<, >).",
};

const enLabels = {
    noHtmlTags: "No HTML Tags",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    noHtmlTags: "No HTML Tags",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels },
    });
