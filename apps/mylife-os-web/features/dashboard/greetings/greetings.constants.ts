import type { MoodTypeValue } from "@workspace/shared/emoji/mood.constants"

// Translation namespace (file path under locales/<locale>/)
export const NS = "dashboard/greetings"

/** A holiday is announced this many days before it starts. */
export const COUNTDOWN_DAYS = 7

/**
 * Special days with the same date every year ("MM-DD"; `end` for a holiday of several days).
 * A new one needs an "occasions.<key>" text in both locales. Lunar festivals (That Luang, Ok Phansa,
 * Hmong New Year) move every year, so they do not fit in this list.
 */
export const HOLIDAYS = [
  { key: "newYear", start: "01-01", end: "01-01", emoji: "🎆" },
  { key: "valentinesDay", start: "02-14", end: "02-14", emoji: "💘" },
  { key: "womensDay", start: "03-08", end: "03-08", emoji: "💐" },
  { key: "laoNewYear", start: "04-14", end: "04-16", emoji: "💦" },
  { key: "labourDay", start: "05-01", end: "05-01", emoji: "🛠️" },
  { key: "childrensDay", start: "06-01", end: "06-01", emoji: "🎈" },
  { key: "teachersDay", start: "10-07", end: "10-07", emoji: "📚" },
  { key: "nationalDay", start: "12-02", end: "12-02", emoji: "🇱🇦" },
] as const

export const BIRTHDAY_EMOJI = "🎂"

/** Parts of the day by the hour they start (user's clock). The last one runs until the first. */
export const DAY_PARTS = [
  { key: "morning", startHour: 5, emoji: "🌅" },
  { key: "afternoon", startHour: 12, emoji: "☀️" },
  { key: "evening", startHour: 16, emoji: "🌇" },
  { key: "night", startHour: 19, emoji: "🌙" },
] as const

/** Meal times (user's clock, "HH:MM"). */
export const MEALS = [
  { key: "breakfast", time: "07:00", emoji: "🍳" },
  { key: "lunch", time: "12:00", emoji: "🍚" },
  { key: "dinner", time: "18:00", emoji: "🍲" },
  { key: "supper", time: "20:00", emoji: "🍜" },
] as const

/** A meal is announced from this many minutes before it until its time. */
export const MEAL_REMINDER_MINUTES = 30

/** The moods to pick from, the value saved for each (`MOOD_TYPES`), and what is shown after picking one. */
export const MOOD_OPTIONS = [
  { key: "happy", mood: "VERY_HAPPY", emoji: "😄", effect: "burst", particles: ["🎉", "😄", "✨", "🎊", "🥳"] },
  { key: "loved", mood: "SMILING_HEARTS", emoji: "🥰", effect: "rise", particles: ["💖", "💕", "🥰", "❤️"] },
  { key: "calm", mood: "RELIEVED", emoji: "😌", effect: "drift", particles: ["🍃", "🌿", "🍃"] },
  { key: "sad", mood: "CRYING", emoji: "😢", effect: "rain", particles: ["💧"] },
  { key: "angry", mood: "ENRAGED", emoji: "😡", effect: "fall", particles: ["🧊", "❄️"] },
  { key: "tired", mood: "SLEEPING", emoji: "😴", effect: "rise", particles: ["💤", "😴"] },
] as const satisfies readonly { mood: MoodTypeValue; [field: string]: unknown }[]

/** Answers of a new visitor to "do you like myLife OS?". */
export const VISITOR_OPTIONS = [
  { key: "love", emoji: "😍", effect: "burst", particles: ["😍", "💖", "✨"] },
  { key: "good", emoji: "🙂", effect: "rise", particles: ["🙂", "👍"] },
  { key: "unsure", emoji: "🤔", effect: "rise", particles: ["🤔", "💭"] },
] as const

/** Where "this browser is not a new visitor" is remembered (see useClosedGreetings). */
export const VISITOR_SCOPE = "visitor"
export const VISITOR_QUESTION_ID = "question"

export const REGISTER_PATH = "/register"

/** The only page that asks a signed-in user for their mood: on the others the box would cover their work. */
export const MOOD_QUESTION_PATH = "/dashboard"

/** How long the popup stays before it closes by itself. */
export const POPUP_MS = 6_000

/** Closed greetings remembered per user (older ones are forgotten). */
export const MAX_CLOSED_GREETINGS = 20
