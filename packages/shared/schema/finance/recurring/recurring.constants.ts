// Plain values for finance recurring items validation (no Zod, no translated text).

export const RECURRING_TITLE_MAX_LENGTH = 120;

/** Mirrors the Prisma enum RecurrenceInterval. */
export const RECURRENCE_INTERVALS = ["DAILY", "WEEKLY", "MONTHLY", "YEARLY"] as const;
export type RecurrenceInterval = (typeof RECURRENCE_INTERVALS)[number];
