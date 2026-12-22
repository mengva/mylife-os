"use client"

import { Monitor, Moon, Palette, Sun } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { useT } from "next-i18next/client"
import { PalettePicker } from "@/components/theme/palette-picker"
import { usePalette } from "@/components/theme/palette-provider"
import type { Locale } from "@/server/packages/locale/common"
import type { PreferenceThemeValue } from "@/server/packages/schema/settings"
import { NS, THEMES } from "../preferences.constants"

const THEME_ICON: Record<PreferenceThemeValue, LucideIcon> = { LIGHT: Sun, DARK: Moon, SYSTEM: Monitor }

interface Props {
  theme: PreferenceThemeValue
  locale: Locale
  onThemeChange: (theme: PreferenceThemeValue) => void
}

export function AppearanceCard({ theme, locale, onThemeChange }: Props) {
  const { t } = useT(NS)
  const { palette, setPalette } = usePalette()

  return (
    <section className="space-y-5 rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-tint text-primary" aria-hidden="true">
          <Palette className="size-5" />
        </span>
        <div>
          <h2 className="font-semibold">{t("appearance.title")}</h2>
          <p className="text-sm text-muted-foreground">{t("appearance.hint")}</p>
        </div>
      </div>

      <div className="space-y-2">
        <p id="pref-theme-label" className="text-sm font-medium">
          {t("appearance.theme")}
        </p>
        <div role="radiogroup" aria-labelledby="pref-theme-label" className="grid grid-cols-3 gap-2">
          {THEMES.map((value) => {
            const Icon = THEME_ICON[value]
            const selected = theme === value
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onThemeChange(value)}
                className={`flex flex-col items-center gap-2 rounded-xl border p-3 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
                  selected
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="size-5" aria-hidden="true" />
                {t(`theme.${value}`)}
              </button>
            )
          })}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">{t("appearance.palette")}</p>
        <PalettePicker
          palette={palette}
          language={locale}
          title={t("appearance.palette")}
          groupLabel={t("appearance.paletteGroup")}
          onChange={setPalette}
        />
      </div>
    </section>
  )
}
