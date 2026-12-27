import { afterEach, describe, expect, it, setSystemTime } from "bun:test"
import { DEFAULT_DATE_SETTINGS, setDateSettings } from "@/lib/dates/date-settings"
import { formatDayLabel, formatListTime, isSameDay } from "./conversations.utils"

const labels = { today: "Today", yesterday: "Yesterday" }

afterEach(() => {
  setDateSettings(DEFAULT_DATE_SETTINGS)
  setSystemTime()
})

describe("days in a conversation", () => {
  it("follow the user's time zone and date format", () => {
    setSystemTime(new Date("2026-12-31T19:00:00.000Z")) // 02:00 on 1 January in Laos
    setDateSettings({ ...DEFAULT_DATE_SETTINGS, timeZone: "Asia/Vientiane", dateFormat: "YYYY-MM-DD" })

    expect(formatDayLabel("2026-12-31T17:30:00.000Z", labels)).toBe("Today")
    expect(formatDayLabel("2026-12-31T16:30:00.000Z", labels)).toBe("Yesterday")
    expect(formatDayLabel("2026-12-30T16:30:00.000Z", labels)).toBe("2026-12-30")
    expect(isSameDay("2026-12-31T16:30:00.000Z", "2026-12-31T17:30:00.000Z")).toBe(false)
    expect(formatListTime("2026-12-31T17:30:00.000Z", "lo")).toBe("00:30")
    expect(formatListTime("2026-12-31T16:30:00.000Z", "lo")).toBe("31 ທ.ວ.")

    setDateSettings({ ...DEFAULT_DATE_SETTINGS, timeZone: "UTC" })
    expect(isSameDay("2026-12-31T16:30:00.000Z", "2026-12-31T17:30:00.000Z")).toBe(true)
  })
})
