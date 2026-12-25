import { describe, expect, it } from "bun:test"
import en from "@/locales/en/settings/preferences.json"
import lo from "@/locales/lo/settings/preferences.json"
import { CURRENCY_CODES } from "@workspace/shared/schema/finance"
import { formatMoney } from "./finance-format"
import { moneyInputProps } from "./money-input"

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

  it("have a name for every offered currency", () => {
    expect(CURRENCY_CODES.filter((code) => !codes.includes(code))).toEqual([])
  })

  it("show cents only when there are any, and never for kip", () => {
    for (const locale of ["en", "lo"] as const) {
      expect(formatMoney(10.5, locale, "USD")).toBe("$10.50")
      expect(formatMoney(1500.07, locale, "THB")).toBe("฿1,500.07")
      expect(formatMoney(10, locale, "USD")).toBe("$10")
      expect(formatMoney(-0.25, locale, "USD")).toBe("-$0.25")
      expect(formatMoney(1500.4, locale)).toBe("₭1,500")
    }
  })

  it("take cents in the amount field, except for kip", () => {
    expect(moneyInputProps("USD")).toEqual({ type: "number", inputMode: "decimal", step: 0.01 })
    expect(moneyInputProps("THB").step).toBe(0.01)
    expect(moneyInputProps("LAK")).toEqual({ type: "number", inputMode: "numeric", step: 1 })
  })

  it("keep the symbols used before", () => {
    const shown = ["LAK", "THB", "USD", "CNY", "VND", "EUR"].map((code) => formatMoney(1500, "lo", code))
    expect(shown).toEqual(["₭1,500", "฿1,500", "$1,500", "¥1,500", "₫1,500", "€1,500"])
  })
})
