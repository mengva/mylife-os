"use client"

import { useEffect } from "react"
import { Check, ChevronDown, Globe2 } from "lucide-react"
import { useChangeLanguage, useT } from "next-i18next/client"
import { LOCALES } from "@workspace/shared/locale/common"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { cn } from "@workspace/ui/lib/utils"
import { APPEARANCE_LABEL_CLASSES, type AppearanceLabelsFrom } from "@/components/theme/appearance-labels"
import { LANGUAGE_NAMES, LOCALE_COOKIE } from "@/lib/i18n/languages"
import { useAppLocale } from "@/lib/i18n/use-app-locale"

/** Compact trigger: a square icon button until the name shows. */
const COMPACT_TRIGGER: Record<AppearanceLabelsFrom, string> = {
  sm: "w-9 px-0 max-sm:justify-center sm:w-auto sm:px-3",
  "2xl": "w-9 px-0 max-2xl:justify-center 2xl:w-auto 2xl:px-3",
}

type LanguageSelectProps = {
  /** Icon only below the `labelsFrom` breakpoint; the language name shows from there up. */
  compact?: boolean
  /** Breakpoint where the compact name appears. Default `sm`. */
  labelsFrom?: AppearanceLabelsFrom
  className?: string
}

/**
 * Language dropdown. Saves the choice in the NEXT_LOCALE cookie, loads the texts of the new
 * language and keeps `<html lang>` in sync.
 */
export function LanguageSelect({ compact = false, labelsFrom = "sm", className }: LanguageSelectProps) {
  const labelClasses = APPEARANCE_LABEL_CLASSES[labelsFrom]
  const { t } = useT("translation")
  const language = useAppLocale()
  const changeLanguage = useChangeLanguage(LOCALE_COOKIE)

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            title={t("appearance.language")}
            aria-label={`${t("appearance.language")}: ${LANGUAGE_NAMES[language]}`}
            className={cn(
              "h-9 justify-between gap-2 rounded-lg border-border bg-card px-3 text-sm font-medium text-foreground shadow-none transition-colors hover:border-primary focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              compact && COMPACT_TRIGGER[labelsFrom],
              className
            )}
          />
        }
      >
        <span className="flex items-center gap-2 truncate">
          <Globe2 className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span lang={language} className={cn("truncate", compact && labelClasses.inline)}>
            {LANGUAGE_NAMES[language]}
          </span>
        </span>
        <ChevronDown
          className={cn("size-3.5 shrink-0 opacity-60", compact && labelClasses.block)}
          aria-hidden="true"
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={6}
        aria-label={t("appearance.language")}
        className="min-w-36 rounded-xl border-border bg-popover p-1 text-popover-foreground shadow-md"
      >
        {LOCALES.map((value) => (
          <DropdownMenuItem
            key={value}
            onClick={() => {
              if (value !== language) void changeLanguage(value)
            }}
            className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors"
          >
            <span lang={value}>{LANGUAGE_NAMES[value]}</span>
            {language === value && <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
