// export daily-life.locale.activities.ts and journal.ts file into this file and other file inside daily-life folder.
export { getValidationMessage, getValidationLabel } from "./daily-life.locale.activities";
export { getValidationMessage as getJournalValidationMessage, getValidationLabel as getJournalValidationLabel } from "./daily-life.locale.journal";

// Re-export types
export type { ValidationMessageKey } from "./daily-life.locale.activities";
export type { ValidationMessageKey as JournalValidationMessageKey } from "./daily-life.locale.journal";
export type { ValidationLabelKey } from "./daily-life.locale.activities";
export type { ValidationLabelKey as JournalValidationLabelKey } from "./daily-life.locale.journal";
