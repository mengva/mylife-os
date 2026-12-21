/* eslint-disable react-hooks/set-state-in-effect */
/* eslint-disable no-unused-vars */
"use client"

import { useEffect, useState } from "react"
import { Check, ChevronDown, Globe2, Laptop, Moon, Sun } from "lucide-react"
import { useT } from "next-i18next/client"
import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { useTheme } from "@/components/theme/theme-provider"
import { usePalette } from "@/components/theme/palette-provider"
import { PalettePicker } from "@/components/theme/palette-picker"
import { DEFAULT_PALETTE } from "@/theme/palettes"
import { UserLoginForm } from "./login-form"
import { MyLifeOsLogo } from "@/components/common/my-life-os-logo"
import { LOGIN_NS } from "../login.constants"

type ThemeMode = "light" | "dark" | "system"

const THEME_OPTIONS: ReadonlyArray<{
  value: ThemeMode
  Icon: typeof Sun
}> = [
    { value: "light", Icon: Sun },
    { value: "dark", Icon: Moon },
    { value: "system", Icon: Laptop },
  ]

export default function SignInPage() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const { t, i18n } = useT(LOGIN_NS)
  const language = i18n.language?.startsWith("lo") ? "lo" : "en"

  const { theme, setTheme } = useTheme()
  const { palette, setPalette } = usePalette()
  const activeTheme: ThemeMode = mounted ? theme : "dark"
  const activePalette = mounted ? palette : DEFAULT_PALETTE

  const currentThemeOption =
    THEME_OPTIONS.find((item) => item.value === activeTheme) ?? THEME_OPTIONS[2]
  const CurrentThemeIcon = currentThemeOption ? currentThemeOption.Icon : Sun

  const changeLanguage = async (nextLanguage: "lo" | "en") => {
    await i18n.changeLanguage(nextLanguage)
    document.cookie = `NEXT_LOCALE=${nextLanguage};path=/;max-age=${365 * 24 * 60 * 60};SameSite=Lax`
  }

  useEffect(() => {
    document.documentElement.lang = language
    document.title = t("page.documentTitle")
  }, [language, t])

  return (
    <main className="login-shell">
      <section className="brand-panel">
        <Link href="/" className="brand-logo" aria-label="MyLife OS home">
          <MyLifeOsLogo />
          <span>MyLife OS</span>
        </Link>

        <div className="brand-copy">
          <h1>{t("page.tagline")}</h1>
          <p>{t("page.intro")}</p>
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
          <PalettePicker
            palette={activePalette}
            language={language}
            title={t("page.paletteTitle")}
            groupLabel={t("page.paletteGroup")}
            onChange={setPalette}
            onCookieSet={(nextPalette) => {
              document.cookie = `palette=${nextPalette};path=/;max-age=${365 * 24 * 60 * 60};SameSite=Lax`
            }}
          />

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  aria-label={t("page.theme.label")}
                  className="h-9 min-w-40 justify-between gap-2 rounded-lg border-border/80 bg-background/80 px-3 text-sm font-medium text-foreground shadow-2xs backdrop-blur-xs transition-colors hover:bg-accent/60"
                />
              }
            >
              <span className="flex items-center gap-2 truncate">
                <CurrentThemeIcon
                  className="h-4 w-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <span className="truncate">{t(`page.theme.${activeTheme}`)}</span>
              </span>
              <ChevronDown
                className="h-3.5 w-3.5 shrink-0 opacity-60"
                aria-hidden="true"
              />
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="end"
              sideOffset={6}
              className="min-w-40 rounded-xl border-border/80 bg-popover p-1 text-popover-foreground shadow-md"
            >
              {THEME_OPTIONS.map(({ value, Icon }) => {
                const isSelected = activeTheme === value;

                return (
                  <DropdownMenuItem
                    key={value}
                    onClick={() => {
                      setTheme(value);
                    }}
                    onSelect={() => {
                      setTheme(value);
                    }}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span>{t(`page.theme.${value}`)}</span>
                    </span>
                    {isSelected && <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="login-language-control">
            <Globe2 size={18} aria-hidden="true" />
            <span className="sr-only">{t("page.language")}</span>
            <div
              className="login-language"
              data-lang={language}
              role="group"
              aria-label={t("page.language")}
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
            <UserLoginForm />
          </div>
        </div>
      </section>
    </main>
  )
}