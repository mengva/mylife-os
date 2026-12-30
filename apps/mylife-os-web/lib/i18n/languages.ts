import type { Locale } from "@workspace/shared/locale/common"

/** Cookie with the chosen language; read by the root layout and the API client. Without it the app is in English. */
export const LOCALE_COOKIE = "NEXT_LOCALE"
/** One year in seconds, as `useChangeLanguage` keeps it. */
export const LOCALE_COOKIE_MAX_AGE = 365 * 24 * 60 * 60

/** Every language by its own name, so a reader finds theirs whatever language is on. */
export const LANGUAGE_NAMES: Record<Locale, string> = {
  lo: "ລາວ",
  en: "English",
  th: "ไทย",
  zh: "中文",
}
