import { describe, expect, it } from "bun:test"
import { contributionAccount, overallProgress } from "./savings.utils"

describe("contributionAccount", () => {
  const account = (id: string, currencyCode: string, extra: { isDefault?: boolean; isActive?: boolean } = {}) => ({
    id, currencyCode, isDefault: false, isActive: true, ...extra,
  })
  it("is the default account in the currency of the goal, or the first one", () => {
    const accounts = [account("usd", "USD", { isDefault: true }), account("a", "LAK"), account("b", "LAK", { isDefault: true })]
    expect(contributionAccount(accounts, "LAK")?.id).toBe("b")
    expect(contributionAccount(accounts.slice(0, 2), "LAK")?.id).toBe("a")
  })
  it("is empty when only archived accounts or other currencies are left", () => {
    expect(contributionAccount([account("old", "LAK", { isActive: false, isDefault: true }), account("thb", "THB")], "LAK")).toBeUndefined()
  })
})

describe("overallProgress", () => {
  it("is the saved part of the target, and 0 without goals or target", () => {
    expect(overallProgress({ saved: 20.5, target: 100 })).toBe(21)
    expect(overallProgress({ saved: 5, target: 0 })).toBe(0)
    expect(overallProgress(undefined)).toBe(0)
  })
})
