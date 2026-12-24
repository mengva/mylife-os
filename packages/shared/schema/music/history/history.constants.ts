// Plain values for listening history validation (no Zod, no translated text).

/** Periods the listening history can be limited to; all of them end now. */
export const HISTORY_RANGES = ["ALL", "TODAY", "WEEK", "MONTH"] as const;
export type HistoryRange = (typeof HISTORY_RANGES)[number];

/** Calendar days in each period, today included (null = no limit). */
export const HISTORY_RANGE_DAYS: Record<HistoryRange, number | null> = {
    ALL: null,
    TODAY: 1,
    WEEK: 7,
    MONTH: 30,
};
