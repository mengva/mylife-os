"use client"

import { useEffect } from "react"
import { Globe2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import type { Locale } from "@/server/packages/locale/common"
import { APPEARANCE_LABEL_CLASSES, type AppearanceLabelsFrom } from "@/components/theme/appearance-labels"

const LOCALES: ReadonlyArray<{ value: Locale; label: string }> = [
  { value: "lo", label: "ລາວ" },
  { value: "en", label: "EN" },
]

/** Remembers the language for the next visit (read by the server and proxy). */
function saveLanguageCookie(locale: Locale) {
  document.cookie = `NEXT_LOCALE=${locale};path=/;max-age=${365 * 24 * 60 * 60};SameSite=Lax`
}

type LanguageToggleProps = {
  /** Shows the globe icon before the switch (hidden below `labelsFrom` when `compact`). */
  showIcon?: boolean
  compact?: boolean
  /** Breakpoint where the compact globe icon appears. Default `sm`. */
  labelsFrom?: AppearanceLabelsFrom
  className?: string
}

/**
 * ລາວ / EN switch with a sliding highlight (`.login-language` styles). Saves the choice
 * in the NEXT_LOCALE cookie and keeps `<html lang>` in sync.
 */
export function LanguageToggle({
  showIcon = true,
  compact = false,
  labelsFrom = "sm",
  className,
}: LanguageToggleProps) {
  const { t, i18n } = useT("translation")
  const language: Locale = i18n.language?.startsWith("lo") ? "lo" : "en"

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  const changeLanguage = async (nextLanguage: Locale) => {
    if (nextLanguage === language) return
    await i18n.changeLanguage(nextLanguage)
    saveLanguageCookie(nextLanguage)
  }

  return (
    <div className={cn("login-language-control", className)}>
      {showIcon && <Globe2 size={18} aria-hidden="true" className={cn(compact && APPEARANCE_LABEL_CLASSES[labelsFrom].block)} />}
      <div className="login-language" data-lang={language} role="group" aria-label={t("appearance.language")}>
        {LOCALES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            lang={value}
            aria-pressed={language === value}
            onClick={() => void changeLanguage(value)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
