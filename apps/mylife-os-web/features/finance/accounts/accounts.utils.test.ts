import { describe, expect, it } from "bun:test"
import { joinAccountLabel, maskAccountNumber } from "./accounts.utils"

describe("maskAccountNumber", () => {
  it("shows only the last 4 digits", () => {
    expect(maskAccountNumber("0101234567")).toBe("•••• 4567")
    expect(maskAccountNumber("12345")).toBe("•••• 2345")
  })
})

describe("joinAccountLabel", () => {
  it("puts the bank before the name, and only the name without a bank", () => {
    expect(joinAccountLabel("BCEL One", "Savings")).toBe("BCEL One · Savings")
    expect(joinAccountLabel(null, "Cash")).toBe("Cash")
  })
})
