"use client"

import { useT } from "next-i18next/client"
import { resolveLocale, type Locale } from "@workspace/shared/locale/common"

/** Current UI language. */
export function useAppLocale(): Locale {
  const { i18n } = useT()
  return resolveLocale(i18n.language)
}
