/* eslint-disable no-unused-vars */
"use client"

import { Check, ChevronDown, Palette } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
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
import type { Locale } from "@/server/packages/locale/common"

type PaletteLanguage = Locale

type PalettePickerProps = {
  palette: PaletteId
  language: PaletteLanguage
  title: string
  groupLabel: string
  onChange: (palette: PaletteId) => void
  onCookieSet?: (value: string) => void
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
}: PalettePickerProps) {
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
            aria-label={`${groupLabel}: ${PALETTES[currentPalette].names[language]}`}
            className="w-fit h-9 justify-between gap-2 whitespace-nowrap border-border bg-card text-sm font-medium text-foreground shadow-none transition-colors hover:border-primary focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          />
        }
      >
        <span className="flex items-center gap-2 whitespace-nowrap">
          <Palette
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <PaletteDots id={currentPalette} />
          <span>{PALETTES[currentPalette].names[language]}</span>
        </span>
        <ChevronDown
          className="size-4 shrink-0 opacity-60"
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
                <span>{PALETTES[id].names[language]}</span>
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