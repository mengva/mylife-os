import { describe, expect, it } from "bun:test"
import { PALETTES, resolvePaletteColors, type PaletteColors, type PaletteId } from "./palettes"

const COLORS = ["brand", "income", "expense", "needs", "wants", "savings", "sun", "accent2"] as const
/** How much of its own color a badge or a delete button has behind the text, at most. */
const PALE = { expense: 0.2 } as Partial<Record<(typeof COLORS)[number], number>>

type Rgb = [number, number, number]
const rgb = (hex: string): Rgb => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16)) as Rgb
const mix = (color: Rgb, ground: Rgb, part: number) => color.map((value, i) => value * part + ground[i]! * (1 - part)) as Rgb

/** Contrast of WCAG 2: 1 (the same) to 21 (black on white). */
function contrast(first: Rgb, second: Rgb): number {
  const [light, dark] = [first, second]
    .map((color) => {
      const [r, g, b] = color.map((value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4)) as Rgb
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    })
    .sort((a, b) => b - a) as [number, number]
  return (light + 0.05) / (dark + 0.05)
}

/** The pairs that are too weak, e.g. "sunText on surface: 2.14". */
function weakTexts(colors: PaletteColors): string[] {
  return COLORS.flatMap((name) => {
    const text = `${name}Text` as const
    const plain = (["surface", "bg", "tint", "soft"] as const).map((key) => [key, rgb(colors[key])] as const)
    const pale = plain.slice(0, 3).map(([key, ground]) => [`${name} on ${key}`, mix(rgb(colors[name]), ground, PALE[name] ?? 0.15)] as const)
    return [...plain, ...pale]
      .map(([ground, color]) => ({ ground, ratio: contrast(rgb(colors[text]), color) }))
      .filter(({ ratio }) => ratio < 4.5)
      .map(({ ground, ratio }) => `${text} on ${ground}: ${ratio.toFixed(2)}`)
  })
}

describe("text colors", () => {
  it("measures contrast as WCAG does", () => {
    expect(contrast(rgb("#000000"), rgb("#FFFFFF"))).toBeCloseTo(21, 5)
    expect(contrast(rgb("#767676"), rgb("#FFFFFF"))).toBeCloseTo(4.54, 2)
  })

  for (const id of Object.keys(PALETTES) as PaletteId[]) {
    for (const mode of ["light", "dark"] as const) {
      it(`can be read in ${id}, ${mode}`, () => {
        expect(weakTexts(resolvePaletteColors(id, mode === "dark"))).toEqual([])
      })

      it(`can be read in ${id}, ${mode}: white on a button, and less important text`, () => {
        const { brand, muted, surface, bg, tint } = resolvePaletteColors(id, mode === "dark")
        expect(contrast(rgb("#FFFFFF"), rgb(brand))).toBeGreaterThanOrEqual(4.5)
        for (const ground of [surface, bg, tint]) expect(contrast(rgb(muted), rgb(ground))).toBeGreaterThanOrEqual(4.5)
      })
    }
  }
})
