import type { JournalEntry, MoodType } from "./journal.types"

// The parts an emoji is made of: keycaps (1️⃣), pictures, flags, skin tones, joiners and tags.
const EMOJI_PARTS_REGEX =
    /[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}|\p{Regional_Indicator}|\p{Emoji_Modifier}|\u200D|\uFE0F|[\u{E0020}-\u{E007F}]/gu

/** Counts the words separated by spaces. Emoji are not words. */
export function countWords(text: string): number {
    return text.replace(EMOJI_PARTS_REGEX, " ").split(/\s+/).filter(Boolean).length
}

/**
 * Picks a mood, or takes it away when it was picked before. The order stays the one they were picked in:
 * the first is the main mood of the day. A new one is not added when there are already `max`.
 */
export function toggleMood(moods: readonly MoodType[], mood: MoodType, max: number): MoodType[] {
    if (moods.includes(mood)) return moods.filter((picked) => picked !== mood)
    return moods.length < max ? [...moods, mood] : [...moods]
}

interface JournalDayAnswers {
    /** null: the server said that the day has no entry; undefined: not known (yet). */
    entry: JournalEntry | null | undefined
    /** The same for the mood of the day. */
    mood: MoodType | null | undefined
    moodLoading: boolean
    /** The day is being asked for (again). */
    fetching: boolean
    /** The last answer was an error. */
    failed: boolean
}

/**
 * What the editor may do with a day. Saving replaces the entry and the mood that the day has, so a day
 * may only be saved as a new one when the last answer of the server was that it is empty.
 */
export function journalDayState({ entry, mood, moodLoading, fetching, failed }: JournalDayAnswers) {
    if (entry) return { failed: false, canSave: !moodLoading }
    return { failed, canSave: entry === null && mood !== undefined && !fetching && !failed }
}
