"use client"

import { useEffect, type ReactNode } from "react"
import Link from "next/link"
import { Globe2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { MyLifeOsLogo } from "@/components/common/my-life-os-logo"
import type { Locale } from "@/server/packages/locale/common"

type AuthShellProps = {
  /** Already translated by the feature that renders the shell. */
  documentTitle: string
  tagline: string
  intro: string
  languageLabel: string
  children: ReactNode
}

/**
 * Two-panel layout used by the guest auth pages (brand panel with palette waves +
 * form panel with the language switch). Uses the existing `.login-shell` styles.
 */
export function AuthShell({
  documentTitle,
  tagline,
  intro,
  languageLabel,
  children,
}: AuthShellProps) {
  const { i18n } = useT()
  const language: Locale = i18n.language?.startsWith("lo") ? "lo" : "en"

  const changeLanguage = async (nextLanguage: Locale) => {
    await i18n.changeLanguage(nextLanguage)
    document.cookie = `NEXT_LOCALE=${nextLanguage};path=/;max-age=${365 * 24 * 60 * 60};SameSite=Lax`
  }

  useEffect(() => {
    document.documentElement.lang = language
    document.title = documentTitle
  }, [language, documentTitle])

  return (
    <main className="login-shell">
      <section className="brand-panel">
        <Link href="/" className="brand-logo" aria-label="MyLife OS home">
          <MyLifeOsLogo width={40} height={40} />
          <span>MyLife OS</span>
        </Link>

        <div className="brand-copy">
          <h1>{tagline}</h1>
          <p>{intro}</p>
        </div>

        <svg
          className="brand-waves"
          viewBox="0 0 600 200"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 90 C100 40 200 140 300 90 S500 40 600 90 V200 H0Z"
            fill="var(--p-w1)"
          />
          <path
            d="M0 120 C120 80 220 170 320 120 S520 80 600 125 V200 H0Z"
            fill="var(--p-w2)"
          />
          <path
            d="M0 155 C110 125 230 190 340 150 S530 125 600 160 V200 H0Z"
            fill="var(--p-w3)"
          />
        </svg>
      </section>

      <section className="form-panel">
        <div className="login-topbar">
          <div className="login-language-control">
            <Globe2 size={18} aria-hidden="true" />
            <span className="sr-only">{languageLabel}</span>
            <div
              className="login-language"
              data-lang={language}
              role="group"
              aria-label={languageLabel}
            >
              <button
                type="button"
                lang="lo"
                aria-pressed={language === "lo"}
                onClick={() => void changeLanguage("lo")}
              >
                ລາວ
              </button>
              <button
                type="button"
                lang="en"
                aria-pressed={language === "en"}
                onClick={() => void changeLanguage("en")}
              >
                EN
              </button>
            </div>
          </div>
        </div>

        <div className="form-center">
          <div className="login-form-container">{children}</div>
        </div>
      </section>
    </main>
  )
}
