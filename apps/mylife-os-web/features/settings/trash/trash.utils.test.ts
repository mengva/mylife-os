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

  it("shows a recurring item with its amount, interval and end", () => {
    const rent = { title: "Rent", type: "EXPENSE", amount: 50.5, currencyCode: "USD", interval: "MONTHLY", startDate: "2026-12-01", endDate: null }
    expect(itemTitle(item("recurringExpense", rent), t, "en")).toBe("Rent · $50.50")
    expect(itemDetails(item("recurringExpense", rent), t, "en")).toBe("type.EXPENSE · recurringInterval.MONTHLY")
    expect(itemDetails(item("recurringExpense", { ...rent, endDate: "2027-12-01" }), t, "en")).toContain("recurringEndDate")
  })

  it("is kip for items trashed before they had a currency", () => {
    expect(itemDetails(item("debt", { ...debt, paidAmount: 100 }), t, "en")).toBe("debtPaid ₭100 ₭1,000")
    expect(itemTitle(item("categoryBudget", { categoryName: "Food", plannedAmount: 300 }), t, "en")).toBe("budgetLine Food ₭300")
  })
})

describe("trash items: music and contacts", () => {
  it("names the item and lists what comes back with it", () => {
    const song = item("song", { title: "Champa", genre: "Ballad", versionCount: 2, audioCount: 1 })
    expect(itemTitle(song, t, "en")).toBe("Champa")
    expect(itemDetails(song, t, "en")).toBe("Ballad · songVersions 2 · songAudios 1")
    expect(itemDetails(item("song", { title: "x", genre: null, versionCount: 1, audioCount: 0 }), t, "en")).toBe("songVersions 1")

    const playlist = item("playlist", { name: "Run", trackCount: 3 })
    expect([itemTitle(playlist, t, "en"), itemDetails(playlist, t, "en")]).toEqual(["Run", "playlistTracks 3"])

    const audio = item("audio", { title: "demo.mp3", songTitle: "Champa", durationSeconds: 61 })
    expect([itemTitle(audio, t, "en"), itemDetails(audio, t, "en")]).toEqual(["demo.mp3", "Champa · 1:01"])
    expect(itemDetails(item("audio", { title: "a", songTitle: "Champa", durationSeconds: null }), t, "en")).toBe("Champa")

    const contact = item("contact", { name: "Noy", nickname: null, phone: "+8562012345678", debtCount: 2 })
    expect([itemTitle(contact, t, "en"), itemDetails(contact, t, "en")]).toEqual(["Noy", "+8562012345678 · contactDebts 2"])

    const receipt = item("receipt", { fileName: "bill.jpg", type: "EXPENSE", amount: 12.5, currencyCode: "USD", note: "Lunch", date: "2026-12-01" })
    expect(itemTitle(receipt, t, "en")).toBe("bill.jpg")
    expect(itemDetails(receipt, t, "en")).toMatch(/^type\.EXPENSE .*12\.5.* · Lunch · .*2026/)

    const photo = { fileName: "a.jpg", kind: "IMAGE", caption: "Vang Vieng", takenAt: "2026-12-10T12:00:00.000Z" }
    const named = item("galleryItem", photo)
    expect(itemTitle(named, t, "en")).toBe("Vang Vieng")
    expect(itemDetails(named, t, "en")).toMatch(/^galleryPhoto · a\.jpg · .*2026/)
    const plain = item("galleryItem", { ...photo, kind: "VIDEO", caption: null })
    expect(itemTitle(plain, t, "en")).toBe("a.jpg")
    expect(itemDetails(plain, t, "en")).toMatch(/^galleryVideo · \d/)
  })
})
