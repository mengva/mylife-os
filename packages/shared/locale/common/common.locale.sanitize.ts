import type { Locale } from "./common.locale.type";
import { createValidationLocale } from "./common.locale.constants";

const en = {
    noHtmlTags: "{label} cannot contain HTML tags (<, >).",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    noHtmlTags: "{label} ຕ້ອງບໍ່ມີແທັກ HTML (<, >).",
};

const th: Record<ValidationMessageKey, string> = {
    noHtmlTags: "{label}ต้องไม่มีแท็ก HTML (<, >)",
};

const zh: Record<ValidationMessageKey, string> = {
    noHtmlTags: "{label}不能包含 HTML 标签（<、>）。",
};

const enLabels = {
    noHtmlTags: "No HTML Tags",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    noHtmlTags: "No HTML Tags",
};

const thLabels: Record<ValidationLabelKey, string> = {
    noHtmlTags: "ไม่มีแท็ก HTML",
};

const zhLabels: Record<ValidationLabelKey, string> = {
    noHtmlTags: "不含 HTML 标签",
};

export const { getValidationMessage, getValidationLabel } =
    createValidationLocale<ValidationMessageKey, ValidationLabelKey>({
        messages: { en, lo, th, zh } satisfies Record<Locale, Record<ValidationMessageKey, string>>,
        labels: { en: enLabels, lo: loLabels, th: thLabels, zh: zhLabels },
    });
