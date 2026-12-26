import { afterEach, describe, expect, it } from "bun:test"
import { DEFAULT_DATE_SETTINGS, setDateSettings } from "@/lib/dates/date-settings"
import { dayBoundaryToIso } from "./activity-history.utils"

afterEach(() => setDateSettings(DEFAULT_DATE_SETTINGS))

describe("dayBoundaryToIso", () => {
  const day = (timeZone: string, value: string) => {
    setDateSettings({ ...DEFAULT_DATE_SETTINGS, timeZone })
    return [dayBoundaryToIso(value, "start"), dayBoundaryToIso(value, "end")]
  }

  it("filters from midnight to midnight on the user's clock", () => {
    expect(day("Asia/Vientiane", "2027-01-01")).toEqual(["2026-12-31T17:00:00.000Z", "2027-01-01T16:59:59.999Z"])
  })

  it("covers the whole day when the clock changes (25 hours)", () => {
    expect(day("America/New_York", "2026-11-01")).toEqual(["2026-11-01T04:00:00.000Z", "2026-11-02T04:59:59.999Z"])
  })
})
