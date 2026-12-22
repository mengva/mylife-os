"use client"

import { useT } from "next-i18next/client"
import type { Locale } from "@/server/packages/locale/common"

/** Current UI language as the shared `Locale` ("en" | "lo"). */
export function useAppLocale(): Locale {
  const { i18n } = useT()
  return i18n.language?.startsWith("lo") ? "lo" : "en"
}
