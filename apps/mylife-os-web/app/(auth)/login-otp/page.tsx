/* eslint-disable no-unused-vars */
"use client"

import { useEffect } from "react"
import Link from "next/link"
import { Globe2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { LoginOtpForm } from "./components/form/login-otp-form"
import { MyLifeOsLogo } from "@/components/my-life-os-logo"

type Language = "lo" | "en"

const copy = {
  lo: {
    tagline: "ຊີວິດ ແລະ ການເງິນ, ຢູ່ບ່ອນດຽວ",
    intro:
      "ພື້ນທີ່ເຮັດວຽກທີ່ສະຫງົບ ສຳລັບວາງແຜນແຕ່ລະມື້, ສ້າງນິໄສ ແລະ ຕິດຕາມທຸກກີບ.",
    language: "ພາສາ",
    title: "MyLife OS · ຢືນຢັນ OTP ເຂົ້າສູ່ລະບົບ",
  },
  en: {
    tagline: "Your life and money, in one place",
    intro:
      "A calm workspace for planning your days, building habits, and tracking every kip.",
    language: "Language",
    title: "MyLife OS · Login OTP",
  },
} satisfies Record<Language, Record<string, string>>

export default function LoginOtpPage() {
  const { i18n } = useT("translation")
  const language: Language = i18n.language?.startsWith("lo") ? "lo" : "en"
  const text = copy[language]

  const changeLanguage = async (nextLanguage: Language) => {
    await i18n.changeLanguage(nextLanguage)
    document.cookie = `NEXT_LOCALE=${nextLanguage};path=/;max-age=${365 * 24 * 60 * 60};SameSite=Lax`
  }

  useEffect(() => {
    document.documentElement.lang = language
    document.title = text.title
  }, [language, text.title])

  return (
    <main className="login-shell">
      <section className="brand-panel">
        <Link href="/" className="brand-logo" aria-label="MyLife OS home">
          <MyLifeOsLogo width={40} height={40} />
          <span>MyLife OS</span>
        </Link>

        <div className="brand-copy">
          <h1>{text.tagline}</h1>
          <p>{text.intro}</p>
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
            <span className="sr-only">{text.language}</span>
            <div
              className="login-language"
              data-lang={language}
              role="group"
              aria-label={text.language}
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
          <div className="login-form-container">
            <LoginOtpForm />
          </div>
        </div>
      </section>
    </main>
  )
}