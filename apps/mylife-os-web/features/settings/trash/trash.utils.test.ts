import { describe, expect, it } from "bun:test"
import type { TrashItem, TrashTranslate } from "./trash.types"
import { itemDetails, itemTitle } from "./trash.utils"

/** Writes the key with its values, so the amounts can be read back. */
const t = ((key: string, params?: object) => [key, ...Object.values(params ?? {})].join(" ")) as unknown as TrashTranslate
const item = (entity: string, summary: Record<string, unknown>) => ({ id: "x", entity, summary }) as unknown as TrashItem

const debt = { direction: "MONEY_I_OWE", personName: "Noy", title: null, principalAmount: 1000, paidAmount: 100.5, paymentCount: 0 }
const goal = { title: "Trip", targetAmount: 500, savedAmount: 20.5, targetDate: null }

describe("trash items: money", () => {
  it("is written in the currency of the debt, goal, contribution, payment and budget", () => {
    expect(itemDetails(item("debt", { ...debt, currencyCode: "THB" }), t, "en")).toBe("debtPaid ฿100.50 ฿1,000")
    expect(itemDetails(item("savingsGoal", { ...goal, currencyCode: "USD" }), t, "en")).toBe("savingsSaved $20.50 $500")
    expect(itemTitle(item("savingsContribution", { goalTitle: "Trip", amount: -5.5, currencyCode: "USD" }), t, "en")).toContain("$5.50")
    expect(itemTitle(item("debtPayment", { direction: "MONEY_I_OWE", personName: "Noy", amount: 5.5, currencyCode: "THB" }), t, "en")).toContain("฿5.50")
    expect(itemTitle(item("categoryBudget", { categoryName: "Food", plannedAmount: 300, currencyCode: "THB" }), t, "en")).toBe("budgetLine Food ฿300")
  })

  it("is kip for items trashed before they had a currency", () => {
    expect(itemDetails(item("debt", { ...debt, paidAmount: 100 }), t, "en")).toBe("debtPaid ₭100 ₭1,000")
    expect(itemTitle(item("categoryBudget", { categoryName: "Food", plannedAmount: 300 }), t, "en")).toBe("budgetLine Food ₭300")
  })
})
