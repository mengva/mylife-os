"use client"

import { useChangeLanguage, useT } from "next-i18next/client"

/** Keeps `<html lang>` in sync with the chosen language. */
function setDocumentLanguage(locale: "en" | "lo") {
  document.documentElement.lang = locale
}

export function LanguageSwitcher() {
  const changeLanguage = useChangeLanguage("NEXT_LOCALE")
  const { i18n } = useT("translation")
  const language = i18n.language?.startsWith("lo") ? "lo" : "en"

  const selectLanguage = (locale: "en" | "lo") => {
    void changeLanguage(locale)
    setDocumentLanguage(locale)
  }

  return (
    <div
      className="bg-surface inline-flex h-10 items-center rounded-xl border border-border p-1"
      role="group"
      aria-label={language === "lo" ? "ເລືອກພາສາ" : "Choose language"}
    >
      {(["lo", "en"] as const).map((locale) => (
        <button
          key={locale}
          type="button"
          onClick={() => selectLanguage(locale)}
          aria-pressed={language === locale}
          className={`h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors ${language === locale ? "bg-brand text-white" : "hover:bg-brand-soft hover:text-ink text-muted-foreground"}`}
        >
          {locale === "lo" ? "ລາວ" : "EN"}
        </button>
      ))}
    </div>
  )
}
