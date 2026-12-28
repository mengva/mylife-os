import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getJournalValidation } from "./journal.variables";
import { zodValidationJournalId } from "../../common/common.variables";

export const getDailyLifeJournalValidation = (locale?: Locale) => {
    const {
        zodValidationJournalEntry,
        zodValidationJournalMood,
        zodValidationJournalDate,
        zodValidationJournalTag,
        zodValidationJournalTitle,
        zodValidationJournalContent,
        zodValidationJournalHighlights,
        zodValidationJournalGratitude,
        zodValidationJournalLessons,
        zodValidationJournalOptionalMood,
        zodValidationJournalMoods,
        zodValidationJournalRequiredMood,
    } = getJournalValidation(locale);

    /** The texts of an entry (Prisma `DailyJournal`). */
    const journalFields = {
        title: zodValidationJournalTitle,
        content: zodValidationJournalContent,
        highlights: zodValidationJournalHighlights,
        gratitude: zodValidationJournalGratitude,
        lessons: zodValidationJournalLessons,
    };

    return {
        /** One day ("YYYY-MM-DD", today or earlier). */
        zodValidationJournalByDate: z.object({ date: zodValidationJournalDate }),
        /**
         * Creates or replaces the entry of that day (one entry per user and day) and its moods.
         * `mood` is the earlier contract, one mood; it only counts when `moods` is left out.
         */
        zodValidationSaveJournal: z.object({
            date: zodValidationJournalDate,
            ...journalFields,
            moods: zodValidationJournalMoods.optional(),
            mood: zodValidationJournalOptionalMood,
        }),
        zodValidationDeleteJournal: z.object({ date: zodValidationJournalDate }),
        /** Sets the mood of a day without touching its entry (the mood question). */
        zodValidationSaveMood: z.object({ date: zodValidationJournalDate, mood: zodValidationJournalRequiredMood }),
        /** The journal editor form (the day comes from the calendar, not the form). */
        zodValidationJournalForm: z.object({ ...journalFields, moods: zodValidationJournalMoods }),

        // ---- Earlier contract (kept for backward compatibility) ----
        zodValidationCreateJournalEntry: z.object({
            entry: zodValidationJournalEntry,
            mood: zodValidationJournalMood,
            date: zodValidationJournalDate,
        }),
        zodValidationUpdateJournalEntry: z.object({
            entry: zodValidationJournalEntry.optional(),
            mood: zodValidationJournalMood.optional(),
            date: zodValidationJournalDate.optional(),
        }).strict(),
        zodValidationDeleteJournalEntry: z.object({
            entryId: zodValidationJournalId,
        }),
        zodValidationAddTagToJournal: z.object({
            entryId: zodValidationJournalId,
            tag: zodValidationJournalTag,
        }),
        zodValidationRemoveTagFromJournal: z.object({
            entryId: zodValidationJournalId,
            tag: zodValidationJournalTag,
        }),
    };
};

const defaultJournalValidation = getDailyLifeJournalValidation("en");

export const zodValidationCreateJournalEntry = defaultJournalValidation.zodValidationCreateJournalEntry;
export const zodValidationUpdateJournalEntry = defaultJournalValidation.zodValidationUpdateJournalEntry;
export const zodValidationDeleteJournalEntry = defaultJournalValidation.zodValidationDeleteJournalEntry;
export const zodValidationAddTagToJournal = defaultJournalValidation.zodValidationAddTagToJournal;
export const zodValidationRemoveTagFromJournal = defaultJournalValidation.zodValidationRemoveTagFromJournal;

export type ZodValidationCreateJournalEntry = z.infer<typeof zodValidationCreateJournalEntry>;
export type ZodValidationUpdateJournalEntry = z.infer<typeof zodValidationUpdateJournalEntry>;
export type ZodValidationDeleteJournalEntry = z.infer<typeof zodValidationDeleteJournalEntry>;
export type ZodValidationAddTagToJournal = z.infer<typeof zodValidationAddTagToJournal>;
export type ZodValidationRemoveTagFromJournal = z.infer<typeof zodValidationRemoveTagFromJournal>;

export const zodValidationJournalByDate = defaultJournalValidation.zodValidationJournalByDate;
export const zodValidationSaveJournal = defaultJournalValidation.zodValidationSaveJournal;
export const zodValidationDeleteJournal = defaultJournalValidation.zodValidationDeleteJournal;
export const zodValidationSaveMood = defaultJournalValidation.zodValidationSaveMood;
export const zodValidationJournalForm = defaultJournalValidation.zodValidationJournalForm;

export type ZodValidationJournalByDate = z.output<typeof zodValidationJournalByDate>;
export type ZodValidationSaveJournal = z.output<typeof zodValidationSaveJournal>;
export type ZodValidationDeleteJournal = z.output<typeof zodValidationDeleteJournal>;
export type ZodValidationSaveMood = z.output<typeof zodValidationSaveMood>;
export type ZodValidationJournalForm = z.input<typeof zodValidationJournalForm>;
