// Plain values for learning-record validation.

export const LEARNING_TITLE_MAX_LENGTH = 150;
export const LEARNING_TOPIC_MAX_LENGTH = 60;
export const LEARNING_URL_MAX_LENGTH = 500;
export const LEARNING_MIN_MINUTES = 1;
/** One session is at most 24 hours. */
export const LEARNING_MAX_MINUTES = 24 * 60;
/** Records returned by one list call (newest first). */
export const LEARNING_LIST_LIMIT = 200;
/** Weeks shown in the "minutes per week" chart. */
export const LEARNING_WEEKS = 8;
