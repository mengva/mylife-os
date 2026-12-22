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
