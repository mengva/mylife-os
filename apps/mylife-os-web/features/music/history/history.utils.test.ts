import { describe, expect, it } from "bun:test"
import type { HistoryEntry } from "./history.types"
import { groupByDay, relativeDay } from "./history.utils"

/** A listen at a local time, so the tests pass in every timezone. */
const entry = (id: string, ...local: [number, number, number, number]): HistoryEntry => ({
  id,
  status: "COMPLETED",
  startedAt: new Date(...local).toISOString(),
  lastPosition: 60,
  trackSeconds: 60,
  listenedSeconds: 60,
  completionRate: 100,
  source: "LIBRARY",
  song: { id: "s1", title: "Song", coverUrl: null },
})

describe("groupByDay", () => {
  it("puts listens of the same local day together and keeps their order", () => {
    const days = groupByDay([entry("a", 2027, 0, 1, 23), entry("b", 2027, 0, 1, 0), entry("c", 2026, 11, 31, 23)])
    expect(days.map((day) => [day.key, day.entries.map((e) => e.id)])).toEqual([
      ["2027-01-01", ["a", "b"]],
      ["2026-12-31", ["c"]],
    ])
  })

  it("returns nothing for no listens", () => {
    expect(groupByDay([])).toEqual([])
  })
})

describe("relativeDay", () => {
  it("names today and yesterday, also across a new year", () => {
    const now = new Date(2027, 0, 1, 9)
    expect(relativeDay("2027-01-01", now)).toBe("today")
    expect(relativeDay("2026-12-31", now)).toBe("yesterday")
    expect(relativeDay("2026-12-30", now)).toBeNull()
  })
})
