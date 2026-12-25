import type { Locale } from "./common.locale.type";

/** Every supported language: Lao, English, Thai and Chinese (Simplified). */
export const LOCALES = ["lo", "en", "th", "zh"] as const;

export type ValidationMessageParams = Record<string, string | number>;

export const interpolateValidationMessage = (
    template: string,
    params?: ValidationMessageParams
): string => {
    if (!params) return template;
    return template.replace(/\{(\w+)\}/g, (match, name: string) =>
        name in params ? String(params[name]) : match
    );
};

const DEFAULT_LOCALE: Locale = "en";

/**
 * The first supported language in a locale or Accept-Language value ("zh-CN,zh;q=0.9" -> "zh").
 * Only the language part counts, so a region never matches ("fr-TH" is not Thai).
 * Falls back to English.
 */
export const resolveLocale = (value?: string | null): Locale => {
    for (const tag of (value ?? "").toLowerCase().split(",")) {
        const language = tag.trim().split(/[-_;]/)[0];
        const locale = LOCALES.find((supported) => supported === language);
        if (locale) return locale;
    }
    return DEFAULT_LOCALE;
};

export type LocaleTable<K extends string> = Record<Locale, Record<K, string>>;

/**
 * Builds a `get(locale, key, params?)` function for one locale table.
 * Falls back to English when the locale is missing or unknown.
 */
export const createMessageGetter = <K extends string>(tables: LocaleTable<K>) =>
    (
        locale: Locale | undefined,
        key: K,
        params?: ValidationMessageParams
    ): string => {
        const table = tables[locale ?? DEFAULT_LOCALE] ?? tables[DEFAULT_LOCALE];
        return interpolateValidationMessage(table[key], params);
    };

/**
 * Builds a `get(locale, key)` function for a label table (no interpolation).
 * Falls back to English when the locale is missing or unknown.
 */
export const createLabelGetter = <K extends string>(tables: LocaleTable<K>) =>
    (locale: Locale | undefined, key: K): string => {
        const table = tables[locale ?? DEFAULT_LOCALE] ?? tables[DEFAULT_LOCALE];
        return table[key];
    };

/**
 * One call that gives you both `getValidationMessage` and `getValidationLabel`.
 */
export const createValidationLocale = <
    MessageKey extends string,
    LabelKey extends string,
>(config: {
    messages: LocaleTable<MessageKey>;
    labels: LocaleTable<LabelKey>;
}) => ({
    getValidationMessage: createMessageGetter<MessageKey>(config.messages),
    getValidationLabel: createLabelGetter<LabelKey>(config.labels),
});