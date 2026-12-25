import type { RecurrenceInterval } from "@workspace/shared/schema/finance";

// Due dates of a recurring item. Every date here is a calendar day at 00:00 UTC.

const DAY_MS = 86_400_000;

export const addDays = (date: Date, days: number): Date => new Date(date.getTime() + days * DAY_MS);

/** The same day `months` later. A shorter month uses its last day (31 January -> 28 February). */
const addMonths = (date: Date, months: number): Date => {
    const result = new Date(date);
    result.setUTCDate(1);
    result.setUTCMonth(result.getUTCMonth() + months);
    const lastDay = new Date(result);
    lastDay.setUTCMonth(lastDay.getUTCMonth() + 1, 0);
    result.setUTCDate(Math.min(date.getUTCDate(), lastDay.getUTCDate()));
    return result;
};

/** Due date number `index` (0 = the start date). Always counted from the start, so the 31st comes back after February. */
const occurrence = (start: Date, interval: RecurrenceInterval, index: number): Date => {
    switch (interval) {
        case "DAILY":
            return addDays(start, index);
        case "WEEKLY":
            return addDays(start, index * 7);
        case "MONTHLY":
            return addMonths(start, index);
        case "YEARLY":
            return addMonths(start, index * 12);
    }
};

/** The first due date on or after `from`. */
export const firstDueFrom = (start: Date, interval: RecurrenceInterval, from: Date): Date => {
    if (from <= start) return start;
    const days = Math.floor((from.getTime() - start.getTime()) / DAY_MS);
    const months = (from.getUTCFullYear() - start.getUTCFullYear()) * 12 + from.getUTCMonth() - start.getUTCMonth();
    const estimates: Record<RecurrenceInterval, number> = {
        DAILY: days,
        WEEKLY: Math.floor(days / 7),
        MONTHLY: months,
        YEARLY: Math.floor(months / 12),
    };
    // The estimate is the right one or the one just before it.
    let index = estimates[interval];
    while (occurrence(start, interval, index) < from) index += 1;
    return occurrence(start, interval, index);
};

/** The user's calendar day. `timezoneOffset` has the sign of `Date.getTimezoneOffset()` (Laos = -420). */
export const userToday = (timezoneOffset: number, now = new Date()): Date =>
    new Date(`${new Date(now.getTime() - timezoneOffset * 60_000).toISOString().slice(0, 10)}T00:00:00.000Z`);
