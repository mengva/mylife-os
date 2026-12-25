import type { DAY_PARTS, HOLIDAYS, MEALS, MOOD_OPTIONS, VISITOR_OPTIONS } from "./greetings.constants"

export type HolidayKey = (typeof HOLIDAYS)[number]["key"]
export type OccasionKey = HolidayKey | "birthday"

/** An occasion to show: the days before it ("countdown") or the day itself ("day"). */
export interface Greeting {
  /** One per occasion, year and phase, so closing the countdown does not close the day itself. */
  id: string
  key: OccasionKey
  phase: "countdown" | "day"
  year: number
  /** 0 on the day itself. */
  daysLeft: number
  emoji: string
}

/** The small message at the top of the screen. `id` is one per day, so each shows once a day. */
export type Popup =
  | { kind: "dayPart"; id: string; key: (typeof DAY_PARTS)[number]["key"]; emoji: string }
  | { kind: "meal"; id: string; key: (typeof MEALS)[number]["key"]; emoji: string; time: string }

export type MoodOption = (typeof MOOD_OPTIONS)[number]
export type VisitorOption = (typeof VISITOR_OPTIONS)[number]
export type EffectKind = MoodOption["effect"] | VisitorOption["effect"]
