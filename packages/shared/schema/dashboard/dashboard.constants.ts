// Plain values for dashboard validation (no Zod, no translated text).
import { isValidDateOnly } from "../finance/finance.constants";

/** Longest period the dashboard summary accepts, in days (start and end included). */
export const DASHBOARD_MAX_RANGE_DAYS = 366;

/** Rows shown in each dashboard section. */
export const DASHBOARD_TOP_CATEGORIES = 4;
export const DASHBOARD_RECENT_TRANSACTIONS = 5;
export const DASHBOARD_ACTIVITY_ITEMS = 6;
export const DASHBOARD_UPCOMING_ITEMS = 5;
/** "Coming up" looks this many days ahead of today. */
export const DASHBOARD_UPCOMING_DAYS = 30;
/** Days in the habit heatmap (5 weeks, ending on the period's end date). */
export const DASHBOARD_HEATMAP_DAYS = 35;

/** Allowed timezone offset in minutes (same sign as JavaScript `Date.getTimezoneOffset()`, e.g. Laos = -420). */
export const DASHBOARD_MAX_TIMEZONE_OFFSET_MINUTES = 14 * 60;

/** A date typed as "YYYY/MM/DD" or "YYYY-MM-DD". */
const DASHBOARD_DATE_INPUT_REGEX = /^\d{4}[/-]\d{2}[/-]\d{2}$/;

/** "2026/12/12" -> "2026-12-12" (the API date form). Other text is returned trimmed. */
export const normalizeDashboardDate = (value: string): string => {
    const trimmed = value.trim();
    return DASHBOARD_DATE_INPUT_REGEX.test(trimmed) ? trimmed.replace(/\//g, "-") : trimmed;
};

/** True for a real calendar date written as "YYYY/MM/DD" or "YYYY-MM-DD". */
export const isValidDashboardDate = (value: string): boolean => isValidDateOnly(normalizeDashboardDate(value));

/** Days from `start` to `end`, both included ("YYYY-MM-DD"). */
export const dashboardRangeDays = (start: string, end: string): number =>
    Math.round(
        (new Date(`${end}T00:00:00.000Z`).getTime() - new Date(`${start}T00:00:00.000Z`).getTime()) / 86_400_000
    ) + 1;
