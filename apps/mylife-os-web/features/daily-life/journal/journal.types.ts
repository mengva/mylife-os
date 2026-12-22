import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"
import type { Locale } from "@/server/packages/locale/common"
import type { MoodTypeValue } from "@/server/packages/emoji/mood.constants"

/** Mood values, the same list as Prisma `MoodType` (shared `MOOD_TYPES`). */
export type MoodType = MoodTypeValue

export type LangCode = Locale;

export const JOURNAL_NS = "daily-life/journal";

// The API entry, inferred from the tRPC router output.
export type JournalDto = inferRouterOutputs<AppRouter>["app"]["dailyLife"]["journal"]["list"][number]

/** One day's entry as the journal components show it. */
export interface JournalEntry {
    id: string;
    /** null when no mood was picked for the day. */
    mood: MoodType | null;
    title: string;
    content: string;
    high: string;
    grat: string;
    less: string;
}
