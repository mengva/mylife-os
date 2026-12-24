import { describe, expect, it } from "bun:test"
import en from "@/locales/en/settings/preferences.json"
import lo from "@/locales/lo/settings/preferences.json"
import { formatMoney } from "./finance-format"

const codes = Object.keys(en.currency)

describe("currencies", () => {
  it("have the same names list in English and Lao", () => {
    expect(Object.keys(lo.currency)).toEqual(codes)
  })

  it("are never written the same way as another currency", () => {
    for (const locale of ["en", "lo"] as const) {
      expect(new Set(codes.map((code) => formatMoney(100, locale, code))).size).toBe(codes.length)
    }
  })

  it("keep the symbols used before", () => {
    const shown = ["LAK", "THB", "USD", "CNY", "VND", "EUR"].map((code) => formatMoney(1500, "lo", code))
    expect(shown).toEqual(["₭1,500", "฿1,500", "$1,500", "¥1,500", "₫1,500", "€1,500"])
  })
})
