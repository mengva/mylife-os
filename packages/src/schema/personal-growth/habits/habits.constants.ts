// Plain values for habit validation. Enum values mirror `enum HabitFrequency` in schema.prisma.

export const HABIT_FREQUENCIES = ["DAILY", "WEEKLY", "CUSTOM"] as const;
export type HabitFrequencyValue = (typeof HABIT_FREQUENCIES)[number];

/** Icon keys a habit may use (the web app maps each key to a Lucide icon). */
export const HABIT_ICONS = [
    "footprints",
    "pen-tool",
    "book-open",
    "dumbbell",
    "languages",
    "droplets",
    "music",
    "moon",
    "repeat",
] as const;
export type HabitIcon = (typeof HABIT_ICONS)[number];
export const HABIT_DEFAULT_ICON: HabitIcon = "repeat";

export const HABIT_NAME_MAX_LENGTH = 100;
export const HABIT_TARGET_MIN = 1;
export const HABIT_TARGET_MAX = 7;

/** Days shown as tick boxes on each habit row. */
export const HABIT_WEEK_DAYS = 7;
/** Days used for the completion rate. */
export const HABIT_RATE_DAYS = 28;
/** Weeks shown in the heatmap. */
export const HABIT_HEATMAP_WEEKS = 12;
