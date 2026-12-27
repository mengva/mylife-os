"use client"

import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { LanguageSelect } from "@/components/language/language-select"
import { usePalette } from "@/components/theme/palette-provider"
import { PalettePicker } from "@/components/theme/palette-picker"
import { ThemeModeSelect } from "@/components/theme/theme-mode-select"
import type { AppearanceLabelsFrom } from "@/components/theme/appearance-labels"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useMounted } from "@/hooks/use-mounted"
import { DEFAULT_PALETTE } from "@/theme/palettes"

type AppearanceControlsProps = {
  /** Show the colour palette dropdown. Default true. */
  palette?: boolean
  /** Hide the palette dropdown on phones (below `sm`) to save space, e.g. in a crowded bar. */
  hidePaletteOnMobile?: boolean
  /** Show the light / dark / auto dropdown. Default true. */
  theme?: boolean
  /** Show the language dropdown. Default true. */
  language?: boolean
  /**
   * Icons only on small screens (below `labelsFrom`), labels from there up, kept on one line.
   * Default true; set false to always show the labels.
   */
  compact?: boolean
  /**
   * With `compact`: where the labels start to show. Default `sm` (640px).
   * Use `2xl` where the row is shared with other content, e.g. the app topbar.
   */
  labelsFrom?: AppearanceLabelsFrom
  className?: string
}

/**
 * Palette + theme + language controls in one row. Drop it anywhere:
 *
 *   <AppearanceControls />                    // all three
 *   <AppearanceControls palette={false} />    // theme + language only
 *   <AppearanceControls theme={false} palette={false} />  // language only
 *   <AppearanceControls hidePaletteOnMobile />  // palette from tablet width up
 *
 * Every choice is saved (palette and language cookies, theme in localStorage) and
 * applies to the whole app at once.
 */
export function AppearanceControls({
  palette: showPalette = true,
  hidePaletteOnMobile = false,
  theme: showTheme = true,
  language: showLanguage = true,
  compact = true,
  labelsFrom = "sm",
  className,
}: AppearanceControlsProps) {
  const { t } = useT("translation")
  const locale = useAppLocale()
  const { palette, setPalette } = usePalette()
  const mounted = useMounted()

  return (
    <div
      className={cn(
        "appearance-controls flex items-center gap-2.5",
        // compact: one row on phones (icon buttons), labels from `sm` up
        compact ? "appearance-controls--compact flex-nowrap gap-1.5 sm:gap-2.5" : "flex-wrap",
        className
      )}
    >
      {showPalette && (
        <PalettePicker
          // The saved palette is only known in the browser.
          palette={mounted ? palette : DEFAULT_PALETTE}
          language={locale}
          title={t("appearance.palette")}
          groupLabel={t("appearance.palette")}
          onChange={setPalette}
          compact={compact}
          labelsFrom={labelsFrom}
          className={cn(hidePaletteOnMobile && "max-sm:hidden")}
        />
      )}
      {showTheme && <ThemeModeSelect compact={compact} labelsFrom={labelsFrom} />}
      {showLanguage && <LanguageSelect compact={compact} labelsFrom={labelsFrom} />}
    </div>
  )
}
