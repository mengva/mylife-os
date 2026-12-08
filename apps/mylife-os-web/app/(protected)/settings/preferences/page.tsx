"use client"

import { Moon, Sun, Globe, Shield } from "lucide-react"
import { useT } from "next-i18next/client"
import { useTheme } from "@/components/containers/theme/theme-provider"
import { usePalette } from "@/components/containers/theme/palette-provider"
import { PalettePicker } from "@/components/containers/theme/palette-picker"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@workspace/ui/components/select"

export default function SettingsPreferencesPage() {
  const { t } = useT("app/layout/translation.sidebar")
  const { theme, setTheme } = useTheme()
  const { palette, setPalette } = usePalette()

  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-6">{t("nav.preferences")}</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-surface p-4">
          <Moon className="size-6 mb-3 text-brand" />
          <h3>{t("general.appearance")}</h3>
          <div className="space-y-3">
            <PalettePicker palette={palette} language="en" title="Palette" groupLabel="Color palettes" onChange={setPalette} />
            <Select value={theme} onValueChange={(value) => setTheme(value as "light" | "dark" | "system")}>
              <SelectTrigger aria-label="Theme"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>
            <label className="flex items-center gap-3 cursor-pointer">
              <Sun className="size-4 text-accent" />
              <span>{t("general.lightMode")}</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <Moon className="size-4 text-brand" />
              <span>{t("general.darkMode")}</span>
            </label>
          </div>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <Globe className="size-6 mb-3 text-brand" />
          <h3>{t("general.language")}</h3>
          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <span>EN</span>
              <svg className="size-3 text-muted-foreground" aria-hidden="true" focusable="false">
                <path d="M12 2c5.523 0 10 4.477 10 10s-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2Zm0 2c3.309 0 6 2.691 6 6s-2.691 6-6 6S6 11.309 6 8s2.691-6 6-6Zm0-2c2.026 0 3.667 1.662 3.667 3.72s-1.641 3.72-3.667 3.72S8.026 8.72 8.026 6c0-2.057-1.628-3.72-3.667-3.72S2.026 3.943 2.026 6c0 2.057 1.641 3.72 3.667 3.72Z" />
              </svg>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <span>LAO</span>
              <svg className="size-3 text-muted-foreground" aria-hidden="true" focusable="false">
                <path d="M12 2c5.523 0 10 4.477 10 10s-4.477 10-10 10S2 17.523 2 12 6.477 2 12 12 17.523 22 12 22Zm0-2c3.309 0 6 2.691 6 6s-2.691 6-6 6S6 11.309 6 8s2.691-6 6-6Zm0-2c2.026 0 3.667 1.662 3.667 3.72s-1.641 3.72-3.667 3.72S8.026 8.72 8.026 6c0-2.057-1.628-3.72-3.667-3.72S2.026 3.943 2.026 6c0 2.057 1.641 3.72 3.667 3.72Z" />
              </svg>
            </label>
          </div>
        </div>
      </div>
      <div className="mt-6 pt-6 border-t border-border">
        <h3 className="font-medium mb-4">{t("general.notifications")}</h3>
        <div className="space-y-3">
          <label className="flex items-center gap-3 cursor-pointer">
            <Shield className="size-4 mr-2 text-muted-foreground" /> {/* Email notifications */}
            <span>{t("general.emailNotifications")}</span>
            <svg className="size-3 transform rotate-180 text-muted-foreground" aria-hidden="true" focusable="false">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <Shield className="size-4 mr-2 text-muted-foreground" /> {/* Push notifications */}
            <span>{t("general.pushNotifications")}</span>
            <svg className="size-3 transform rotate-180 text-muted-foreground" aria-hidden="true" focusable="false">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </label>
        </div>
      </div>
    </div>
  )
}
