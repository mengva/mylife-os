// Plain values for daily-life activities validation (no Zod, no translated text).

import { CATEGORY_COLOR_TOKENS, type CategoryColorToken } from "../../finance/finance.constants";

export const ACTIVITY_NAME_MAX_LENGTH = 120;
export const ACTIVITY_DESCRIPTION_MAX_LENGTH = 500;
export const ACTIVITY_CATEGORY_MAX_LENGTH = 80;
export const ACTIVITY_TAG_MAX_LENGTH = 50;

/** Activity title (Prisma `Activity.title`). */
export const ACTIVITY_TITLE_MAX_LENGTH = ACTIVITY_NAME_MAX_LENGTH;
export const ACTIVITY_LOCATION_MAX_LENGTH = 160;

/** Category name (Prisma `ActivityCategory.name`). */
export const ACTIVITY_CATEGORY_NAME_MAX_LENGTH = ACTIVITY_CATEGORY_MAX_LENGTH;

/** Longest range one `list` call may load (a week view needs 7 days; a month view 42). */
export const ACTIVITY_LIST_MAX_RANGE_DAYS = 62;

/**
 * Category colours are theme token names stored in `ActivityCategory.color`
 * (the same tokens as finance categories), never hex values, so they follow
 * the active palette and light / dark mode.
 */
export const ACTIVITY_CATEGORY_COLORS = CATEGORY_COLOR_TOKENS;

export type ActivityCategoryColor = CategoryColorToken;

export const DEFAULT_ACTIVITY_CATEGORY_COLOR: ActivityCategoryColor = "brand";

/** "HH:mm", 00:00 – 23:59. */
export const ACTIVITY_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
