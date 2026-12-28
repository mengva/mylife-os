// Plain values for daily-life journal validation (no Zod, no translated text).

export const JOURNAL_ENTRY_MAX_LENGTH = 2000;
export const JOURNAL_TAG_MAX_LENGTH = 50;

/** Prisma `DailyJournal.title`. */
export const JOURNAL_TITLE_MAX_LENGTH = 150;
/** Prisma `DailyJournal.content` ("Your day"). */
export const JOURNAL_CONTENT_MAX_LENGTH = 5000;
/** Prisma `DailyJournal.highlights` / `gratitude` / `lessons`. */
export const JOURNAL_SECTION_MAX_LENGTH = 2000;

/** Moods that can be picked for one day (Prisma `DailyMood.moods`). */
export const JOURNAL_MOODS_MAX = 5;

/** Most recent entries returned by `list` (more than a year of daily writing). */
export const JOURNAL_LIST_LIMIT = 400;
