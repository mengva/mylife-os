import { describe, expect, it } from "bun:test"
import { createDateFormat, createNumberFormat, intlLocale } from "./intl-format"

describe("intlLocale", () => {
  const date = new Date("2027-01-15T00:00:00.000Z")
  const written = (locale: "lo" | "en" | "th" | "zh", english?: "en-US" | "en-GB") =>
    createDateFormat(intlLocale(locale, english), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date)

  it("writes a date in each language with the same year (Thai too, not 2570)", () => {
    expect(written("lo")).toBe("15 ມ.ກ. 2027")
    expect(written("en")).toBe("Jan 15, 2027")
    expect(written("th")).toBe("15 ม.ค. 2027")
    expect(written("zh")).toBe("2027年1月15日")
  })

  it("only changes English when British English is asked", () => {
    expect(written("en", "en-GB")).toBe("15 Jan 2027")
    for (const locale of ["lo", "th", "zh"] as const) expect(written(locale, "en-GB")).toBe(written(locale))
  })
})

// Bun (like Node, Safari and Firefox) has the CLDR Lao data, so the Lao text can be checked
// against the real Intl. In Chrome, which has none, createDateFormat still gives this text.
const icuLao = (options: Intl.DateTimeFormatOptions, date: Date) => new Intl.DateTimeFormat("lo-LA", options).format(date)

/** Every option set the app formats Lao dates with. */
const OPTION_SETS: Intl.DateTimeFormatOptions[] = [
  { day: "numeric", month: "short", year: "numeric" },
  { day: "numeric", month: "long", year: "numeric" },
  { day: "numeric", month: "short" },
  { day: "numeric", month: "long" },
  { month: "short" },
  { month: "long", year: "numeric" },
  { month: "short", year: "numeric" },
  { weekday: "short" },
  { weekday: "narrow" },
  { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  { weekday: "short", day: "numeric", month: "short" },
  { hour: "2-digit", minute: "2-digit" },
  { hour: "2-digit", minute: "2-digit", hour12: false },
  { dateStyle: "medium" },
  { dateStyle: "long" },
  { dateStyle: "medium", timeStyle: "short" },
  { year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" },
]

/** One day in each month (so every weekday appears too) at morning, evening and midnight hours. */
const DATES = Array.from({ length: 12 }, (_, month) =>
  [0, 9, 19].map((hour) => new Date(Date.UTC(2027, month, 3 + month, hour, 5, 7)))
).flat()

describe("createDateFormat (Lao)", () => {
  it("matches the CLDR Lao text of Intl for every option set the app uses", () => {
    for (const options of OPTION_SETS) {
      const ours = createDateFormat("lo-LA", { ...options, timeZone: "UTC" })
      for (const date of DATES) {
        expect(`${JSON.stringify(options)} ${ours.format(date)}`).toBe(
          `${JSON.stringify(options)} ${icuLao({ ...options, timeZone: "UTC" }, date)}`
        )
      }
    }
  })

  it("uses the time zone it is given, or the local one", () => {
    const date = new Date(Date.UTC(2027, 0, 15, 20, 30))
    expect(createDateFormat("lo", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Vientiane" }).format(date))
      .toBe("16 ມ.ກ., 03:30")
    expect(createDateFormat("lo", { dateStyle: "medium", timeStyle: "short" }).format(date)).toBe(
      icuLao({ dateStyle: "medium", timeStyle: "short" }, date)
    )
  })

  it("formats now when no date is given, accepts a timestamp, and refuses an invalid date like Intl", () => {
    expect(createDateFormat("lo", { year: "numeric" }).format()).toBe(String(new Date().getFullYear()))
    expect(createDateFormat("lo", { month: "long", timeZone: "UTC" }).format(Date.UTC(2027, 11, 1))).toBe("ທັນວາ")
    expect(() => createDateFormat("lo", { month: "long" }).format(new Date("nope"))).toThrow(RangeError)
  })

  it("leaves other languages to Intl", () => {
    const date = new Date(Date.UTC(2027, 0, 15))
    for (const locale of ["en-US", "en-GB"]) {
      const options = { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" } as const
      expect(createDateFormat(locale, options).format(date)).toBe(new Intl.DateTimeFormat(locale, options).format(date))
    }
  })
})

describe("createNumberFormat (Lao)", () => {
  it("writes Lao numbers like English: comma for thousands, point for decimals", () => {
    expect(createNumberFormat("lo-LA").format(1_234_567)).toBe("1,234,567")
    expect(createNumberFormat("lo-LA", { maximumFractionDigits: 1 }).format(12.54)).toBe("12.5")
    expect(
      createNumberFormat("lo-LA", { style: "currency", currency: "LAK", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 }).format(-1_250_000)
    ).toBe("-₭1,250,000")
  })

  it("names compact amounts with Lao units", () => {
    const compact = createNumberFormat("lo-LA", {
      style: "currency", currency: "LAK", currencyDisplay: "narrowSymbol", notation: "compact", maximumFractionDigits: 1,
    })
    expect([1_250, 1_250_000, 2_500_000_000, 950].map((value) => compact.format(value))).toEqual([
      "₭1.3 ພັນ", "₭1.3 ລ້ານ", "₭2.5 ຕື້", "₭950",
    ])
  })

  it("leaves other languages to Intl", () => {
    const options = { style: "currency", currency: "LAK", currencyDisplay: "narrowSymbol", notation: "compact", maximumFractionDigits: 1 } as const
    expect(createNumberFormat("en-US", options).format(1_250_000)).toBe(new Intl.NumberFormat("en-US", options).format(1_250_000))
  })
})
