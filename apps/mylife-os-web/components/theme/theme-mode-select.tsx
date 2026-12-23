"use client"

import { Check, ChevronDown, Laptop, Moon, Sun } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { cn } from "@workspace/ui/lib/utils"
import { useTheme } from "@/components/theme/theme-provider"
import { useMounted } from "@/hooks/use-mounted"
import { APPEARANCE_LABEL_CLASSES, type AppearanceLabelsFrom } from "@/components/theme/appearance-labels"

/** Compact trigger: a square icon button until the labels show. */
const COMPACT_TRIGGER: Record<AppearanceLabelsFrom, string> = {
  sm: "w-9 px-0 max-sm:justify-center sm:w-auto sm:min-w-36 sm:px-3",
  "2xl": "w-9 px-0 max-2xl:justify-center 2xl:w-auto 2xl:min-w-36 2xl:px-3",
}

type ThemeMode = ReturnType<typeof useTheme>["theme"]

const THEME_OPTIONS: ReadonlyArray<{ value: ThemeMode; Icon: typeof Sun }> = [
  { value: "light", Icon: Sun },
  { value: "dark", Icon: Moon },
  { value: "system", Icon: Laptop },
]

type ThemeModeSelectProps = {
  /** Icon only below the `labelsFrom` breakpoint; the label shows from there up. */
  compact?: boolean
  /** Breakpoint where the compact label appears. Default `sm`. */
  labelsFrom?: AppearanceLabelsFrom
  className?: string
}

/** Light / dark / auto dropdown. Text comes from the default namespace (`appearance.*`). */
export function ThemeModeSelect({ compact = false, labelsFrom = "sm", className }: ThemeModeSelectProps) {
  const labelClasses = APPEARANCE_LABEL_CLASSES[labelsFrom]
  const { t } = useT("translation")
  const { theme, setTheme } = useTheme()
  const mounted = useMounted()
  // The saved theme is only known in the browser; render "system" until then.
  const activeTheme: ThemeMode = mounted ? theme : "system"
  const { Icon: CurrentIcon } = THEME_OPTIONS.find((option) => option.value === activeTheme) ?? THEME_OPTIONS[2]!
  const currentLabel = t(`appearance.${activeTheme}`)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            title={t("appearance.theme")}
            aria-label={`${t("appearance.theme")}: ${currentLabel}`}
            className={cn(
              "h-9 justify-between gap-2 rounded-lg border-border bg-card px-3 text-sm font-medium text-foreground shadow-none transition-colors hover:border-primary focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              compact ? COMPACT_TRIGGER[labelsFrom] : "min-w-36",
              className
            )}
          />
        }
      >
        <span className="flex items-center gap-2 truncate">
          <CurrentIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className={cn("truncate", compact && labelClasses.inline)}>{currentLabel}</span>
        </span>
        <ChevronDown
          className={cn("size-3.5 shrink-0 opacity-60", compact && labelClasses.block)}
          aria-hidden="true"
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={6}
        aria-label={t("appearance.theme")}
        className="min-w-40 rounded-xl border-border bg-popover p-1 text-popover-foreground shadow-md"
      >
        {THEME_OPTIONS.map(({ value, Icon }) => (
          <DropdownMenuItem
            key={value}
            onClick={() => setTheme(value)}
            className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors"
          >
            <span className="flex items-center gap-2">
              <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>{t(`appearance.${value}`)}</span>
            </span>
            {activeTheme === value && <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
