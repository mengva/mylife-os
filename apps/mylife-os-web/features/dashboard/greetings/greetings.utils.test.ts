import { describe, expect, it } from "bun:test"
import { MOODS } from "@/features/daily-life/journal/data/mood-items"
import en from "@/locales/en/dashboard/greetings.json"
import lo from "@/locales/lo/dashboard/greetings.json"
import { DAY_PARTS, HOLIDAYS, MAX_CLOSED_GREETINGS, MEALS, MOOD_OPTIONS, VISITOR_OPTIONS } from "./greetings.constants"
import { addClosedId, findGreeting, findPopup, moodQuestionId, nowMinute, parseClosedIds } from "./greetings.utils"

const on = (today: string, dateOfBirth: string | null = null, closed: string[] = []) => findGreeting(today, dateOfBirth, closed)

describe("findGreeting: holidays", () => {
  it("counts down to New Year from 7 days before, across the year change", () => {
    expect(on("2026-12-24")).toBeNull()
    expect(on("2026-12-25")).toMatchObject({ key: "newYear", phase: "countdown", daysLeft: 7, year: 2027 })
    expect(on("2026-12-31")).toMatchObject({ phase: "countdown", daysLeft: 1, year: 2027 })
    expect(on("2027-01-01")).toMatchObject({ key: "newYear", phase: "day", daysLeft: 0, year: 2027 })
    expect(on("2027-01-02")).toBeNull()
  })

  it("greets on every day of Lao New Year", () => {
    expect(on("2027-04-13")).toMatchObject({ key: "laoNewYear", phase: "countdown", daysLeft: 1 })
    for (const day of ["2027-04-14", "2027-04-15", "2027-04-16"]) {
      expect(on(day)).toMatchObject({ key: "laoNewYear", phase: "day", daysLeft: 0 })
    }
    expect(on("2027-04-17")).toBeNull()
  })

  it("counts down to Valentine's Day and greets on February 14", () => {
    expect(on("2027-02-06")).toBeNull()
    expect(on("2027-02-07")).toMatchObject({ key: "valentinesDay", phase: "countdown", daysLeft: 7 })
    expect(on("2027-02-14")).toMatchObject({ key: "valentinesDay", phase: "day" })
    expect(on("2027-02-15")).toBeNull()
  })

  it("greets on the first day of every holiday", () => {
    for (const { key, start } of HOLIDAYS) expect(on(`2027-${start}`)).toMatchObject({ key, phase: "day" })
  })
})

describe("findGreeting: birthday", () => {
  it("greets on the birthday only, without a countdown", () => {
    expect(on("2027-08-20", "1995-08-20")).toMatchObject({ key: "birthday", phase: "day" })
    expect(on("2027-08-19", "1995-08-20")).toBeNull()
    expect(on("2027-08-20", null)).toBeNull()
  })

  it("comes before a holiday, which follows when it is closed", () => {
    const birthday = on("2027-01-01", "1995-01-01")
    expect(birthday?.key).toBe("birthday")
    expect(on("2027-01-01", "1995-01-01", [birthday!.id])?.key).toBe("newYear")
  })

  it("greets someone born on February 29 every year", () => {
    expect(on("2028-02-29", "1996-02-29")?.key).toBe("birthday")
    expect(on("2028-02-28", "1996-02-29")).toBeNull()
    expect(on("2027-02-28", "1996-02-29")?.key).toBe("birthday")
  })
})

describe("findPopup: part of the day", () => {
  const at = (time: string, closed: string[] = []) => findPopup(`2027-02-10T${time}`, closed)

  it("greets by the hour", () => {
    const expected = {
      "05:00": "morning", "11:59": "morning", "12:00": "afternoon", "15:59": "afternoon",
      "16:00": "evening", "18:59": "evening", "19:00": "night", "23:59": "night", "00:00": "night", "04:59": "night",
    }
    for (const [time, key] of Object.entries(expected)) expect(at(time)).toMatchObject({ kind: "dayPart", key })
  })

  it("shows once per part of the day and again the next day", () => {
    const closed = [at("08:00")!.id]
    expect(at("09:00", closed)).toBeNull()
    expect(at("13:00", closed)?.key).toBe("afternoon")
    expect(findPopup("2027-02-11T08:00", closed)?.key).toBe("morning")
  })

  it("does not greet the same night again after midnight", () => {
    const closed = [findPopup("2026-12-31T22:00", [])!.id]
    expect(findPopup("2027-01-01T00:30", closed)).toBeNull()
    expect(findPopup("2027-01-01T22:00", closed)?.key).toBe("night")
  })
})

describe("moodQuestionId", () => {
  it("is one per day, and a day lasts until 05:00", () => {
    expect(moodQuestionId("2026-12-31T05:00")).toBe("mood:2026-12-31")
    expect(moodQuestionId("2026-12-31T23:59")).toBe("mood:2026-12-31")
    expect(moodQuestionId("2027-01-01T04:59")).toBe("mood:2026-12-31")
    expect(moodQuestionId("2027-01-01T05:00")).toBe("mood:2027-01-01")
  })
})

describe("findPopup: meals", () => {
  const greeted = DAY_PARTS.map(({ key }) => `${key}:2027-02-10`)
  const at = (time: string, closed: string[] = greeted) => findPopup(`2027-02-10T${time}`, closed)

  it("reminds from 30 minutes before each meal until its time", () => {
    const windows = { breakfast: ["06:29", "06:30", "06:59", "07:00"], lunch: ["11:29", "11:30", "11:59", "12:00"], dinner: ["17:29", "17:30", "17:59", "18:00"], supper: ["19:29", "19:30", "19:59", "20:00"] }
    expect(Object.keys(windows)).toEqual(MEALS.map((meal) => meal.key))
    for (const [key, [before, first, last, after]] of Object.entries(windows)) {
      expect(at(before!)).toBeNull()
      expect(at(first!)).toMatchObject({ kind: "meal", key })
      expect(at(last!)).toMatchObject({ kind: "meal", key })
      expect(at(after!)).toBeNull()
    }
  })

  it("follows the greeting, and shows once a day", () => {
    expect(at("11:45", [])?.key).toBe("morning")
    const lunch = at("11:45")!
    expect(lunch.key).toBe("lunch")
    expect(at("11:50", [...greeted, lunch.id])).toBeNull()
  })
})

it("reads the user's clock as a date and minute", () => {
  expect(nowMinute()).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
})

describe("closed greetings", () => {
  it("hides a closed countdown until the day itself, and next year shows it again", () => {
    const closed = [on("2026-12-25")!.id]
    expect(on("2026-12-28", null, closed)).toBeNull()
    expect(on("2027-01-01", null, closed)).toMatchObject({ phase: "day" })
    expect(on("2027-12-28", null, closed)).toMatchObject({ phase: "countdown", year: 2028 })
  })

  it("saves each id once and forgets the oldest", () => {
    expect(addClosedId(addClosedId(null, "a"), "a")).toBe('["a"]')
    let saved: string | null = null
    for (let i = 0; i <= MAX_CLOSED_GREETINGS; i++) saved = addClosedId(saved, `id-${i}`)
    expect(parseClosedIds(saved)).toHaveLength(MAX_CLOSED_GREETINGS)
    expect(parseClosedIds(saved)).not.toContain("id-0")
  })

  it("treats damaged saved data as nothing closed", () => {
    for (const saved of [null, "", "{", '{"a":1}', "5"]) expect(parseClosedIds(saved)).toEqual([])
    expect(parseClosedIds('["a",1]')).toEqual(["a"])
  })
})

describe("mood options", () => {
  it("save a mood that shows the same emoji in the journal and the report", () => {
    for (const { mood, emoji } of MOOD_OPTIONS) expect(MOODS.find((item) => item.key === mood)?.emoji).toBe(emoji)
  })
})

describe("greeting texts", () => {
  it("exist for every mood and visitor answer in both languages", () => {
    for (const texts of [en, lo]) {
      expect(Object.keys(texts.mood.options)).toEqual(MOOD_OPTIONS.map((option) => option.key))
      expect(Object.keys(texts.visitor.options)).toEqual(VISITOR_OPTIONS.map((option) => option.key))
    }
  })

  it("exist for every part of the day and meal in both languages", () => {
    for (const texts of [en, lo]) {
      expect(Object.keys(texts.dayParts)).toEqual(DAY_PARTS.map((part) => part.key))
      expect(Object.keys(texts.meals)).toEqual(MEALS.map((meal) => meal.key))
    }
  })

  it("exist for every occasion in both languages", () => {
    for (const texts of [en, lo]) {
      expect(Object.keys(texts.occasions).sort()).toEqual(["birthday", ...HOLIDAYS.map((h) => h.key)].sort())
    }
    for (const { key } of HOLIDAYS) {
      expect(Object.keys(lo.occasions[key])).toEqual(["name", "title", "message"])
      expect(Object.keys(en.occasions[key])).toEqual(["name", "title", "message"])
    }
  })
})
