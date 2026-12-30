import { describe, expect, it } from "bun:test"
import { toOptionalAmount } from "./money-input"

describe("toOptionalAmount", () => {
  it("reads an empty field as not entered, and 0 as an amount", () => {
    expect(toOptionalAmount("")).toBeUndefined()
    expect(toOptionalAmount(undefined)).toBeUndefined()
    expect(toOptionalAmount(null)).toBeUndefined()
    expect(toOptionalAmount("0")).toBe(0)
  })

  it("reads an amount with or without decimals", () => {
    expect(toOptionalAmount("20.5")).toBe(20.5)
    expect(toOptionalAmount("430000")).toBe(430_000)
    expect(toOptionalAmount(12)).toBe(12)
  })
})
