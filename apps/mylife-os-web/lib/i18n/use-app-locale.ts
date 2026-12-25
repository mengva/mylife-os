"use client"

import { useT } from "next-i18next/client"
import type { PreferenceLocaleValue } from "@workspace/shared/schema/settings"

/**
 * The languages the web app is translated into and offers: PREFERENCE_LOCALES.
 * The shared `Locale` can hold more (the API also answers in Thai and Chinese).
 */
export type AppLocale = PreferenceLocaleValue

/** Current UI language. */
export function useAppLocale(): AppLocale {
  const { i18n } = useT()
  return i18n.language?.startsWith("lo") ? "lo" : "en"
}
