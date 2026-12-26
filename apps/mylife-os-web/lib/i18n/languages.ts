import type { Locale } from "@workspace/shared/locale/common"

/** Cookie with the chosen language; read by proxy.ts, the root layout and the API client. */
export const LOCALE_COOKIE = "NEXT_LOCALE"

/** Every language by its own name, so a reader finds theirs whatever language is on. */
export const LANGUAGE_NAMES: Record<Locale, string> = {
  lo: "ລາວ",
  en: "English",
  th: "ไทย",
  zh: "中文",
}
