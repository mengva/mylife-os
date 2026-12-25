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
    /** The day's mood (`DailyMood`), or null when none was picked. */
    mood: MoodType | null;
    createdAt: string;
    updatedAt: string;
}

/** The mood of one day; it can exist without a journal entry. */
export interface DayMoodDto {
    date: string;
    mood: MoodType | null;
}
