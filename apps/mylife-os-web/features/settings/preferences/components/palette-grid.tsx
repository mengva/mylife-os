"use client"

import { Check } from "lucide-react"
import { DEFAULT_PALETTE, PALETTES, isPaletteId, type PaletteId } from "@/theme/palettes"
import { paletteName } from "@/theme/palette-names"
import type { Locale } from "@workspace/shared/locale/common"

const PALETTE_IDS = Object.keys(PALETTES) as PaletteId[]

interface Props {
  palette: PaletteId
  locale: Locale
  labelId: string
  onChange: (palette: PaletteId) => void
}

/** Preview dots: each palette's own colours, so the user can compare them. */
function PaletteSwatches({ id }: { id: PaletteId }) {
  const { deep, brand, sun } = PALETTES[id].light
  return (
    <span className="flex items-center" aria-hidden="true">
      {[deep, brand, sun].map((color, index) => (
        <i
          key={`${color}-${index}`}
          className="-ml-1.5 size-5 rounded-full border-2 border-card first:ml-0"
          style={{ backgroundColor: color }}
        />
      ))}
    </span>
  )
}

/** Colour palette chooser laid out as a grid, matching the theme options. */
export function PaletteGrid({ palette, locale, labelId, onChange }: Props) {
  const current = isPaletteId(palette) ? palette : DEFAULT_PALETTE

  return (
    <div role="radiogroup" aria-labelledby={labelId} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {PALETTE_IDS.map((id) => {
        const selected = id === current
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(id)}
            className={`relative flex flex-col items-center gap-2 rounded-xl border p-3 text-center text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
              selected
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {selected && <Check className="absolute top-2 right-2 size-4 text-primary" aria-hidden="true" />}
            <PaletteSwatches id={id} />
            {paletteName(id, locale)}
          </button>
        )
      })}
    </div>
  )
}
