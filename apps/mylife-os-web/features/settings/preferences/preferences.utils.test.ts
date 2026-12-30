import { describe, expect, it } from "bun:test"
import { DEFAULT_PREFERENCES } from "@workspace/shared/schema/settings"
import { deviceTimezone } from "@/lib/dates/date-settings"
import type { Preferences } from "./preferences.types"
import { formatDateExample, toFormValues } from "./preferences.utils"

const IN_USE = { locale: "en", theme: "DARK" } as const
const saved = (change: object = {}): Preferences => ({ ...DEFAULT_PREFERENCES, updatedAt: "2026-12-26T00:00:00.000Z", ...change })

describe("toFormValues", () => {
  it("shows the saved time zone, format and week", () => {
    const values = { timezone: "Asia/Tokyo", dateFormat: "YYYY-MM-DD", weekStartsOn: 0 } as const
    expect(toFormValues(saved(values), IN_USE)).toMatchObject(values)
  })

  it("shows the time zone of the device while nothing is saved", () => {
    expect(toFormValues(saved({ updatedAt: null, timezone: "Asia/Vientiane" }), IN_USE).timezone).toBe(deviceTimezone() ?? "Asia/Vientiane")
  })

  it("falls back to the defaults for values that are no longer offered", () => {
    expect(toFormValues(saved({ timezone: "Mars/Base", weekStartsOn: 3 }), IN_USE)).toMatchObject({ timezone: "Asia/Vientiane", weekStartsOn: 1 })
  })

  it("shows the language and theme in use, whether nothing or something else is saved", () => {
    expect(toFormValues(saved({ updatedAt: null }), IN_USE)).toMatchObject(IN_USE)
    expect(toFormValues(saved({ locale: "th", theme: "LIGHT" }), IN_USE)).toMatchObject(IN_USE)
  })
})

describe("formatDateExample", () => {
  it("writes today in the chosen format", () => {
    const now = new Date(2026, 11, 5, 12)
    expect(formatDateExample("DD/MM/YYYY", now)).toBe("05/12/2026")
    expect(formatDateExample("MM/DD/YYYY", now)).toBe("12/05/2026")
    expect(formatDateExample("YYYY-MM-DD", now)).toBe("2026-12-05")
    expect(formatDateExample(undefined, now)).toBe("")
  })
})
