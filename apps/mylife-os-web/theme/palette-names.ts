import type { Locale } from "@workspace/shared/locale/common"
import { PALETTES, type PaletteId } from "./palettes"

/** Names in the languages that `PALETTES` does not name itself. */
const MORE_NAMES: Record<PaletteId, Record<Exclude<Locale, "lo" | "en">, string>> = {
  teal: { th: "เขียวมรกต", zh: "青绿" },
  ocean: { th: "ฟ้าน้ำทะเล", zh: "海洋蓝" },
  indigo: { th: "คราม + ทอง", zh: "靛蓝与金" },
  terra: { th: "ดินเผาอบอุ่น", zh: "暖陶土" },
  plum: { th: "ม่วงสงบ", zh: "静谧紫" },
}

/** The name of a palette in a UI language. */
export const paletteName = (id: PaletteId, locale: Locale): string =>
  ({ ...PALETTES[id].names, ...MORE_NAMES[id] })[locale]
