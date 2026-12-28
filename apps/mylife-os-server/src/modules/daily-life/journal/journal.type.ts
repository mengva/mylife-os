import type { MoodType } from "@/server/generated/client";

// Journal DTOs. `date` is "YYYY-MM-DD", timestamps ISO strings.

export interface JournalDto {
    id: string;
    date: string;
    title: string | null;
    content: string;
    highlights: string | null;
    gratitude: string | null;
    lessons: string | null;
    /** The day's main mood (the first of `moods`), or null when none was picked. */
    mood: MoodType | null;
    /** Every mood of the day (`DailyMood`), in the order they were picked. */
    moods: MoodType[];
    createdAt: string;
    updatedAt: string;
}

/** The moods of one day; they can exist without a journal entry. `mood` is the first of `moods`. */
export interface DayMoodDto {
    date: string;
    mood: MoodType | null;
    moods: MoodType[];
}
