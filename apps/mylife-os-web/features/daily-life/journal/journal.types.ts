import type { RouterOutputs } from "@/lib/trpc/types"
import type { Locale } from "@workspace/shared/locale/common"
import type { MoodTypeValue } from "@workspace/shared/emoji/mood.constants"

/** Mood values, the same list as Prisma `MoodType` (shared `MOOD_TYPES`). */
export type MoodType = MoodTypeValue

export type LangCode = Locale;

export const JOURNAL_NS = "daily-life/journal";

// The API entry, inferred from the tRPC router output.
export type JournalDto = RouterOutputs["app"]["dailyLife"]["journal"]["list"][number]

/** One day's entry as the journal components show it. */
export interface JournalEntry {
    id: string;
    /** The moods of the day, the main one first; empty when none was picked. */
    moods: MoodType[];
    title: string;
    content: string;
    high: string;
    grat: string;
    less: string;
}
