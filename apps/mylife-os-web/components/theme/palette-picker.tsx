"use client"

import { Check, ChevronDown, Palette } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  DEFAULT_PALETTE,
  PALETTES,
  isPaletteId,
  type PaletteId,
} from "@/theme/palettes"
import type { Locale } from "@workspace/shared/locale/common"
import { paletteName } from "@/theme/palette-names"
import { APPEARANCE_LABEL_CLASSES, type AppearanceLabelsFrom } from "@/components/theme/appearance-labels"

type PaletteLanguage = Locale

/** Compact trigger padding: tighter until the name shows. */
const COMPACT_TRIGGER: Record<AppearanceLabelsFrom, string> = {
  sm: "px-2.5 sm:px-3",
  "2xl": "px-2.5 2xl:px-3",
}

type PalettePickerProps = {
  palette: PaletteId
  language: PaletteLanguage
  title: string
  groupLabel: string
  onChange: (palette: PaletteId) => void
  onCookieSet?: (value: string) => void
  /** Icon and colour dots only below the `labelsFrom` breakpoint; the name shows from there up. */
  compact?: boolean
  /** Breakpoint where the compact name appears. Default `sm`. */
  labelsFrom?: AppearanceLabelsFrom
  /** Extra classes for the trigger button. */
  className?: string
}

const PALETTE_IDS = Object.keys(PALETTES) as PaletteId[]

function PaletteDots({ id }: { id: PaletteId }) {
  const { deep, brand, sun } = PALETTES[id].light

  return (
    <span className="flex shrink-0 items-center" aria-hidden="true">
      {[deep, brand, sun].map((color, index) => (
        <i
          key={`${color}-${index}`}
          className="-ml-1 size-4 rounded-full border-2 border-popover first:ml-0"
          style={{ backgroundColor: color }}
        />
      ))}
    </span>
  )
}

export function PalettePicker({
  palette = DEFAULT_PALETTE,
  language,
  title,
  groupLabel,
  onChange,
  onCookieSet,
  compact = false,
  labelsFrom = "sm",
  className,
}: PalettePickerProps) {
  const labelClasses = APPEARANCE_LABEL_CLASSES[labelsFrom]
  const currentPalette: PaletteId = isPaletteId(palette)
    ? palette
    : DEFAULT_PALETTE

  const handleSelect = (id: PaletteId) => {
    if (!isPaletteId(id)) return
    onChange(id)
    onCookieSet?.(id)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            title={title}
            aria-label={`${groupLabel}: ${paletteName(currentPalette, language)}`}
            className={cn(
              "w-fit h-9 justify-between gap-2 whitespace-nowrap border-border bg-card text-sm font-medium text-foreground shadow-none transition-colors hover:border-primary focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              compact && COMPACT_TRIGGER[labelsFrom],
              className
            )}
          />
        }
      >
        <span className="flex items-center gap-2 whitespace-nowrap">
          <Palette
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <PaletteDots id={currentPalette} />
          <span className={cn(compact && labelClasses.inline)}>{paletteName(currentPalette, language)}</span>
        </span>
        <ChevronDown
          className={cn("size-4 shrink-0 opacity-60", compact && labelClasses.block)}
          aria-hidden="true"
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        sideOffset={6}
        aria-label={groupLabel}
        className="w-max whitespace-nowrap rounded-xl border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
      >
        {PALETTE_IDS.map((id) => {
          const isSelected = id === currentPalette

          return (
            <DropdownMenuItem
              key={id}
              onClick={() => handleSelect(id)}
              onSelect={() => handleSelect(id)}
              className="flex cursor-pointer items-center justify-between gap-3 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium focus:bg-accent"
            >
              <span className="flex items-center gap-2.5">
                <PaletteDots id={id} />
                <span>{paletteName(id, language)}</span>
              </span>
              {isSelected && (
                <Check
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
              )}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}