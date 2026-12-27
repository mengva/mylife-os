import { describe, expect, it } from "bun:test"
import en from "@/locales/en/finance/recurring.json"
import lo from "@/locales/lo/finance/recurring.json"
import { countDue, dueState, sortByDue } from "./recurring.utils"

const now = new Date(2026, 11, 26, 23, 30) // late in the evening, local time
const item = (id: string, nextDueDate: string | null, isActive = true) => ({ id, nextDueDate, isActive })

const items = [
  item("ended", null),
  item("paused", "2026-12-01", false),
  item("later", "2027-01-31"),
  item("soon", "2027-01-02"),
  item("today", "2026-12-26"),
  item("late", "2026-12-23"),
]

describe("recurring items", () => {
  it("knows where an item stands on the user's day", () => {
    const states = Object.fromEntries(items.map((i) => [i.id, dueState(i, now)]))
    expect(states).toEqual({
      ended: { status: "ENDED", days: 0 },
      paused: { status: "PAUSED", days: -25 },
      later: { status: "UPCOMING", days: 36 },
      soon: { status: "UPCOMING", days: 7 },
      today: { status: "TODAY", days: 0 },
      late: { status: "OVERDUE", days: -3 },
    })
  })

  it("lists running items by due date, then paused, then ended", () => {
    expect(sortByDue(items, now).map((i) => i.id)).toEqual(["late", "today", "soon", "later", "paused", "ended"])
  })

  it("counts overdue, due in 7 days and running items, without paused and ended ones", () => {
    expect(countDue(items, now)).toEqual({ overdue: 1, soon: 2, running: 4 })
  })

  it("has the same text keys in English and Lao", () => {
    const keys = (value: object, path = ""): string[] =>
      Object.entries(value).flatMap(([key, v]) => (typeof v === "string" ? [path + key] : keys(v, `${path}${key}.`)))
    expect(keys(lo)).toEqual(keys(en))
  })
})
