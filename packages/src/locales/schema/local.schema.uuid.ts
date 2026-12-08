import type { Locale } from "../../../../apps/mylife-os-server/src/server/trpc/trpc.context";

const DEFAULT_LOCALE = "en" as Locale;

type Params = Record<string, string | number>;

const en = {
    required: "{label} is required",
    invalidUuid: "Invalid UUID format",
};

export type ValidationMessageKey = keyof typeof en;

const lo: Record<ValidationMessageKey, string> = {
    required: "ກະລຸນາລະບຸ {label}",
    invalidUuid: "ຮູບແບບ UUID ບໍ່ຖືກຕ້ອງ",
};

const enLabels = {
    uuid: "UUID",
};

export type ValidationLabelKey = keyof typeof enLabels;

const loLabels: Record<ValidationLabelKey, string> = {
    uuid: "UUID",
};

const MESSAGES: Record<Locale, Record<ValidationMessageKey, string>> = { en, lo };
const LABELS: Record<Locale, Record<ValidationLabelKey, string>> = {
    en: enLabels,
    lo: loLabels,
};

const interpolate = (template: string, params?: Params): string => {
    if (!params) return template;
    return template.replace(/\{(\w+)\}/g, (match, name: string) =>
        name in params ? String(params[name]) : match
    );
};

export const getValidationMessage = (
    locale: Locale | undefined,
    key: ValidationMessageKey,
    params?: Params
): string => {
    const table = MESSAGES[locale ?? DEFAULT_LOCALE] ?? MESSAGES[DEFAULT_LOCALE];
    return interpolate(table[key], params);
};

export const getValidationLabel = (
    locale: Locale | undefined,
    key: ValidationLabelKey
): string => {
    const table = LABELS[locale ?? DEFAULT_LOCALE] ?? LABELS[DEFAULT_LOCALE];
    return table[key];
};