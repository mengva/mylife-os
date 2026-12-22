// Plain values for report validation (no Zod, no translated text).

/** "month": the current calendar month. "six-months": the current month and the five before it. */
export const REPORT_PERIODS = ["month", "six-months"] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number];

/** Number of calendar months each period covers. */
export const REPORT_PERIOD_MONTHS: Record<ReportPeriod, number> = {
    month: 1,
    "six-months": 6,
};

/** Months shown in the income vs expenses chart, whatever the period. */
export const REPORT_TREND_MONTHS = 6;

/** Rows shown before the rest are folded into "Other" / cut. */
export const REPORT_TOP_CATEGORIES = 5;
export const REPORT_TOP_ITEMS = 5;
export const REPORT_TOP_MOODS = 6;
