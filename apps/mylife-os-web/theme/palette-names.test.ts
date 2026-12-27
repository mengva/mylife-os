import { describe, expect, it } from "bun:test"
import { LOCALES } from "@workspace/shared/locale/common"
import { paletteName } from "./palette-names"
import { PALETTES, type PaletteId } from "./palettes"

const IDS = Object.keys(PALETTES) as PaletteId[]

describe("paletteName", () => {
  it("names every palette in every language, never two the same", () => {
    for (const locale of LOCALES) {
      const names = IDS.map((id) => paletteName(id, locale))
      expect(names.every((name) => name.trim())).toBe(true)
      expect(new Set(names).size).toBe(IDS.length)
    }
  })

  it("keeps the Lao and English names of the palette itself", () => {
    for (const id of IDS) expect([paletteName(id, "lo"), paletteName(id, "en")]).toEqual([PALETTES[id].names.lo, PALETTES[id].names.en])
  })
})
