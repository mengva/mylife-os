import { afterEach, describe, expect, it, setSystemTime } from "bun:test"
import { DEFAULT_DATE_SETTINGS, setDateSettings } from "@/lib/dates/date-settings"
import type { Goal } from "./goals.types"
import { daysUntil, formatDate, isOverdue } from "./goals.utils"

const goal = (targetDate: string | null, status = "IN_PROGRESS") => ({ targetDate, status }) as Goal

afterEach(() => {
  setDateSettings(DEFAULT_DATE_SETTINGS)
  setSystemTime()
})

describe("goal dates", () => {
  it("count from the user's today", () => {
    setSystemTime(new Date("2026-12-31T19:00:00.000Z")) // 02:00 on 1 January in Laos
    const target = "2026-12-31T00:00:00.000Z"

    setDateSettings({ ...DEFAULT_DATE_SETTINGS, timeZone: "Asia/Vientiane" })
    expect([daysUntil(target), isOverdue(goal(target))]).toEqual([-1, true])
    setDateSettings({ ...DEFAULT_DATE_SETTINGS, timeZone: "America/New_York" })
    expect([daysUntil(target), isOverdue(goal(target))]).toEqual([0, false])
  })

  it("are never overdue without a target or once finished", () => {
    expect(isOverdue(goal(null))).toBe(false)
    expect(isOverdue(goal("2000-01-01", "COMPLETED"))).toBe(false)
    expect(isOverdue(goal("2000-01-01", "CANCELLED"))).toBe(false)
  })

  it("are written in the user's format, whatever the time zone", () => {
    setDateSettings({ ...DEFAULT_DATE_SETTINGS, timeZone: "America/New_York" })
    expect(formatDate("2026-12-31T00:00:00.000Z")).toBe("31/12/2026")
    expect(formatDate(null)).toBe("—")
  })
})
