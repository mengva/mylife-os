import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getJournalValidation } from "./journal.variables";
import { zodValidationJournalId } from "../../common/common.variables";

export const getDailyLifeJournalValidation = (locale?: Locale) => {
    const {
        // zodValidationJournalId,
        zodValidationJournalEntry,
        zodValidationJournalMood,
        zodValidationJournalDate,
        zodValidationJournalTag,
    } = getJournalValidation(locale);

    return {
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