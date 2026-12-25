import { todayDateOnly } from "@/lib/finance/finance-format"
import {
  BIRTHDAY_EMOJI,
  COUNTDOWN_DAYS,
  DAY_PARTS,
  HOLIDAYS,
  MAX_CLOSED_GREETINGS,
  MEAL_REMINDER_MINUTES,
  MEALS,
} from "./greetings.constants"
import type { Greeting, Popup } from "./greetings.types"

const DAY_MS = 86_400_000

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00.000Z`) - Date.parse(`${from}T00:00:00.000Z`)) / DAY_MS)

const isLeapYear = (year: number) => new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1

function birthdayGreeting(today: string, dateOfBirth: string | null): Greeting | null {
  if (!dateOfBirth) return null
  const year = Number(today.slice(0, 4))
  const born = dateOfBirth.slice(5, 10)
  // Someone born on February 29 is greeted on the 28th in other years.
  const day = born === "02-29" && !isLeapYear(year) ? "02-28" : born
  if (today.slice(5) !== day) return null
  return { id: `birthday:${year}:day`, key: "birthday", phase: "day", year, daysLeft: 0, emoji: BIRTHDAY_EMOJI }
}

function holidayGreetings(today: string): Greeting[] {
  const thisYear = Number(today.slice(0, 4))
  const found: Greeting[] = []
  // Next year too: New Year is announced in December.
  for (const year of [thisYear, thisYear + 1]) {
    for (const { key, start, end, emoji } of HOLIDAYS) {
      const daysLeft = daysBetween(today, `${year}-${start}`)
      if (daysLeft > COUNTDOWN_DAYS || daysBetween(today, `${year}-${end}`) < 0) continue
      const phase = daysLeft > 0 ? "countdown" : "day"
      found.push({ id: `${key}:${year}:${phase}`, key, phase, year, daysLeft: Math.max(0, daysLeft), emoji })
    }
  }
  return found.sort((a, b) => a.daysLeft - b.daysLeft)
}

/**
 * The greeting for a day, or null. The user's birthday comes first, then a holiday today, then the
 * next one. Dates are "YYYY-MM-DD" in the user's timezone.
 */
export function findGreeting(today: string, dateOfBirth: string | null, closedIds: readonly string[]): Greeting | null {
  const birthday = birthdayGreeting(today, dateOfBirth)
  const greetings = [...(birthday ? [birthday] : []), ...holidayGreetings(today)]
  return greetings.find((greeting) => !closedIds.includes(greeting.id)) ?? null
}

/** Now on the user's clock as "YYYY-MM-DDTHH:MM". */
export function nowMinute(): string {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${todayDateOnly()}T${pad(now.getHours())}:${pad(now.getMinutes())}`
}

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

/** The day a moment belongs to ("YYYY-MM-DD"). A day lasts until the morning: 01:00 is still last night. */
export function dayOf(now: string): string {
  const date = now.slice(0, 10)
  if (Number(now.slice(11, 13)) >= DAY_PARTS[0].startHour) return date
  return new Date(Date.parse(`${date}T00:00:00.000Z`) - DAY_MS).toISOString().slice(0, 10)
}

function dayPartPopup(now: string): Popup {
  const hour = Number(now.slice(11, 13))
  // Before the first part it is still the last one (night), with the id of the evening before.
  const { key, emoji } = (DAY_PARTS.filter(({ startHour }) => hour >= startHour).at(-1) ?? DAY_PARTS.at(-1))!
  return { kind: "dayPart", id: `${key}:${dayOf(now)}`, key, emoji }
}

/** One id per day, so the mood is asked once a day. */
export const moodQuestionId = (now: string) => `mood:${dayOf(now)}`

/**
 * The popup for a moment ("YYYY-MM-DDTHH:MM", user's clock), or null: first the greeting for this
 * part of the day, then the meal that is about to start.
 */
export function findPopup(now: string, closedIds: readonly string[]): Popup | null {
  const popups = [dayPartPopup(now)]
  const minute = minutesOf(now.slice(11))
  for (const { key, time, emoji } of MEALS) {
    const minutesLeft = minutesOf(time) - minute
    if (minutesLeft <= 0 || minutesLeft > MEAL_REMINDER_MINUTES) continue
    popups.push({ kind: "meal", id: `${key}:${now.slice(0, 10)}`, key, emoji, time })
  }
  return popups.find((popup) => !closedIds.includes(popup.id)) ?? null
}

/** Closed greeting ids from their saved text; anything unreadable counts as none. */
export function parseClosedIds(saved: string | null): string[] {
  if (!saved) return []
  try {
    const value: unknown = JSON.parse(saved)
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : []
  } catch {
    return []
  }
}

/** The text to save after closing `id`. */
export const addClosedId = (saved: string | null, id: string): string =>
  JSON.stringify([...parseClosedIds(saved).filter((closed) => closed !== id), id].slice(-MAX_CLOSED_GREETINGS))
