import { describe, expect, it } from "bun:test"
import { formatExchangeRate } from "./exchange-rate"

const usd = (amount?: number | null) => ({ amount, currencyCode: "USD" })
const thb = (amount?: number | null) => ({ amount, currencyCode: "THB" })
const lak = (amount?: number | null) => ({ amount, currencyCode: "LAK" })

describe("formatExchangeRate", () => {
  it("puts the currency that is worth more first, whichever way the money goes", () => {
    expect(formatExchangeRate(usd(100), lak(2_150_000), "en")).toBe("1 USD = 21,500 LAK")
    expect(formatExchangeRate(lak(2_150_000), usd(100), "lo")).toBe("1 USD = 21,500 LAK")
    expect(formatExchangeRate(thb(100.5), lak(65_000), "en")).toBe("1 THB = 646.766 LAK")
  })

  it("shows nothing for one currency or while an amount is missing", () => {
    expect(formatExchangeRate(usd(10), usd(10), "en")).toBeNull()
    for (const amount of [undefined, null, 0, Number.NaN, -5]) {
      expect(formatExchangeRate(usd(100), lak(amount), "en")).toBeNull()
      expect(formatExchangeRate(usd(amount), lak(100), "en")).toBeNull()
    }
  })
})
