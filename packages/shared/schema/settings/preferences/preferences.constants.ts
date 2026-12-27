import { LOCALES } from "../../../locale/common";
import { CURRENCY_CODES } from "../../finance/finance.constants";

// Plain values for preference validation (no Zod, no translated text).
// Stored in `UserSetting` (string / int columns); defaults mirror schema.prisma.

export const PREFERENCE_CURRENCIES = CURRENCY_CODES;
export type PreferenceCurrencyValue = (typeof PREFERENCE_CURRENCIES)[number];

export const PREFERENCE_LOCALES = LOCALES;
export type PreferenceLocaleValue = (typeof PREFERENCE_LOCALES)[number];

export const PREFERENCE_TIMEZONES = [
    "Asia/Vientiane",
    "Asia/Bangkok",
    "Asia/Ho_Chi_Minh",
    "Asia/Shanghai",
    "Asia/Singapore",
    "Asia/Tokyo",
    "Asia/Seoul",
    "Australia/Sydney",
    "Europe/London",
    "Europe/Paris",
    "America/New_York",
    "America/Los_Angeles",
    "UTC",
] as const;
export type PreferenceTimezoneValue = (typeof PREFERENCE_TIMEZONES)[number];

export const PREFERENCE_DATE_FORMATS = ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"] as const;
export type PreferenceDateFormatValue = (typeof PREFERENCE_DATE_FORMATS)[number];

export const PREFERENCE_THEMES = ["LIGHT", "DARK", "SYSTEM"] as const;
export type PreferenceThemeValue = (typeof PREFERENCE_THEMES)[number];

/** 0 = Sunday, 1 = Monday, 6 = Saturday (same numbering as Date.getDay()). */
export const PREFERENCE_WEEK_STARTS = [1, 0, 6] as const;
export type PreferenceWeekStartValue = (typeof PREFERENCE_WEEK_STARTS)[number];

export const DEFAULT_PREFERENCES = {
    currencyCode: "LAK",
    locale: "lo",
    timezone: "Asia/Vientiane",
    dateFormat: "DD/MM/YYYY",
    theme: "SYSTEM",
    weekStartsOn: 1,
} as const;
