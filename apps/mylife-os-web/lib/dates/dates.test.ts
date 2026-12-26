import { afterEach, describe, expect, it } from "bun:test"
import { LOCALES } from "@workspace/shared/locale/common"
import { DEFAULT_PREFERENCES, PREFERENCE_TIMEZONES } from "@workspace/shared/schema/settings"
import { createDateFormat } from "@/lib/i18n/intl-format"
import {
  DEFAULT_DATE_SETTINGS,
  deviceTimezone,
  getDateSettings,
  setDateSettings,
  toDateSettings,
  type DateSettings,
} from "./date-settings"
import {
  addDays,
  clockTime,
  dayKey,
  daysUntil,
  formatDateOnly,
  formatDateTime,
  formatDayHeading,
  formatDayParts,
  formatMomentDay,
  momentOf,
  startOfWeek,
  timezoneOffset,
  todayDateOnly,
} from "./dates"

const choose = (settings: Partial<DateSettings>) => setDateSettings({ ...DEFAULT_DATE_SETTINGS, ...settings })
afterEach(() => setDateSettings(DEFAULT_DATE_SETTINGS))

/** 02:00 on 1 January in Laos, 14:00 on 31 December in New York. */
const NEW_YEAR = "2026-12-31T19:00:00.000Z"

describe("the user's time zone", () => {
  it("decides the day, the clock and the offset of a moment", () => {
    const at = (timeZone: string) => {
      choose({ timeZone })
      const now = new Date(NEW_YEAR)
      return [dayKey(NEW_YEAR), clockTime(NEW_YEAR), todayDateOnly(now), timezoneOffset(now), daysUntil("2027-01-02", now)]
    }
    expect(at("Asia/Vientiane")).toEqual(["2027-01-01", "02:00", "2027-01-01", -420, 1])
    expect(at("America/New_York")).toEqual(["2026-12-31", "14:00", "2026-12-31", 300, 2])
    expect(at("UTC")).toEqual(["2026-12-31", "19:00", "2026-12-31", 0, 2])
  })

  it("is the one of the device until another is set", () => {
    const now = new Date(NEW_YEAR)
    expect(timezoneOffset(now)).toBe(now.getTimezoneOffset() || 0)
    expect(clockTime(now)).toBe(`${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`)
  })

  it("turns a day and a time into the right moment and back, in every zone", () => {
    for (const timeZone of PREFERENCE_TIMEZONES) {
      choose({ timeZone })
      for (const [day, time] of [["2026-01-15", "00:00"], ["2026-07-15", "23:59"], ["2026-12-31", "09:30"]] as const) {
        const moment = momentOf(day, time)
        expect([timeZone, dayKey(moment), clockTime(moment)]).toEqual([timeZone, day, time])
      }
    }
    choose({ timeZone: "Asia/Vientiane" })
    expect(momentOf("2027-01-01")).toBe("2026-12-31T17:00:00.000Z")
  })

  it("follows the clock changes of a zone with summer time", () => {
    choose({ timeZone: "America/New_York" }) // forward on 8 March 2026, back on 1 November 2026
    expect(momentOf("2026-03-07", "12:00")).toBe("2026-03-07T17:00:00.000Z")
    expect(momentOf("2026-03-08", "12:00")).toBe("2026-03-08T16:00:00.000Z")
    expect(momentOf("2026-03-08", "00:00")).toBe("2026-03-08T05:00:00.000Z")
    expect(momentOf("2026-11-01", "12:00")).toBe("2026-11-01T17:00:00.000Z")
    choose({ timeZone: "Australia/Sydney" }) // back on 5 April 2026
    expect(momentOf("2026-04-05", "00:00")).toBe("2026-04-04T13:00:00.000Z")
    expect(momentOf("2026-04-05", "12:00")).toBe("2026-04-05T02:00:00.000Z")
  })

  it("is used by every date text without a zone of its own, in every language", () => {
    choose({ timeZone: "Asia/Vientiane" })
    for (const locale of LOCALES) {
      const day = (options: Intl.DateTimeFormatOptions) =>
        createDateFormat(locale, { day: "numeric", ...options }).format(new Date(NEW_YEAR)).replace(/\D/g, "")
      expect(day({})).toBe("1")
      expect(day({ timeZone: "UTC" })).toBe("31")
    }
  })
})

describe("calendar days", () => {
  it("move over months and years", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01")
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29")
  })

  it("start the week on the user's day", () => {
    const wednesday = "2026-12-30"
    const starts = ([1, 0, 6] as const).map((weekStartsOn) => {
      choose({ weekStartsOn })
      const start = startOfWeek(wednesday)
      expect(startOfWeek(start)).toBe(start)
      expect(startOfWeek(addDays(start, 6))).toBe(start)
      return start
    })
    expect(starts).toEqual(["2026-12-28", "2026-12-27", "2026-12-26"])
  })
})

describe("the user's date format", () => {
  it("writes every full date", () => {
    expect(formatDateOnly("2026-12-05")).toBe("05/12/2026")
    choose({ dateFormat: "MM/DD/YYYY", timeZone: "Asia/Vientiane" })
    expect(formatDateOnly("2026-12-05")).toBe("12/05/2026")
    expect(formatMomentDay(NEW_YEAR)).toBe("01/01/2027")
    choose({ dateFormat: "YYYY-MM-DD", timeZone: "Asia/Vientiane" })
    expect(formatDateTime(NEW_YEAR, "lo")).toBe("2027-01-01, 2:00")
    expect(formatDateTime(NEW_YEAR, "en", "en-GB")).toBe("2027-01-01, 02:00")
    expect(formatDateTime(NEW_YEAR, "en")).toMatch(/^2027-01-01, 2:00\sAM$/)
  })

  it("leaves nothing and unknown texts alone", () => {
    expect([formatDateOnly(null), formatDateOnly(undefined), formatDateOnly(""), formatDateOnly("soon")]).toEqual(["", "", "", "soon"])
  })

  it("keeps the names of days and months in the language", () => {
    expect(formatDayHeading("2026-12-22", "lo")).toBe("ວັນອັງຄານ 22/12/2026")
    expect(formatDayHeading("2026-12-22", "en")).toBe("Tuesday 22/12/2026")
    expect(formatDayParts("2026-12-22", "lo", { day: "numeric", month: "short" })).toBe("22 ທ.ວ.")
    expect(formatDayParts("2026-12-01", "en", { month: "long", year: "numeric" })).toBe("December 2026")
  })
})

describe("settings from the saved preferences", () => {
  const saved = { ...DEFAULT_PREFERENCES, updatedAt: "2026-12-26T00:00:00.000Z" }

  it("are the saved ones", () => {
    expect(toDateSettings({ ...saved, timezone: "Asia/Tokyo", dateFormat: "YYYY-MM-DD", weekStartsOn: 0 })).toEqual({
      timeZone: "Asia/Tokyo",
      dateFormat: "YYYY-MM-DD",
      weekStartsOn: 0,
    })
  })

  it("keep the time zone of the device while nothing is saved or known", () => {
    expect(toDateSettings({ ...saved, updatedAt: null }).timeZone).toBeUndefined()
    expect(toDateSettings(undefined)).toEqual(DEFAULT_DATE_SETTINGS)
    expect(getDateSettings()).toEqual(DEFAULT_DATE_SETTINGS)
  })

  it("fall back to the defaults for values that are no longer offered", () => {
    expect(toDateSettings({ ...saved, timezone: "Mars/Base", dateFormat: "D.M.Y", weekStartsOn: 3 })).toEqual(DEFAULT_DATE_SETTINGS)
  })

  it("suggest the zone of the device when it is in the list", () => {
    expect(deviceTimezone("Asia/Bangkok")).toBe("Asia/Bangkok")
    expect(deviceTimezone("Asia/Saigon")).toBe("Asia/Ho_Chi_Minh") // what Chrome reports in Vietnam
    expect(deviceTimezone("Africa/Cairo")).toBeUndefined()
  })
})
