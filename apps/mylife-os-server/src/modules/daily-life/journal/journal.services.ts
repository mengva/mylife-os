import type { MoodType } from "@/server/generated/client";
import {
    JOURNAL_LIST_LIMIT,
    type ZodValidationSaveJournal,
    type ZodValidationSaveMood,
} from "@workspace/shared/schema/daily-life";
import {
    dailyLifeError,
    dateOnlyToDate,
    emptyToNull,
    toDateOnly,
    type DailyLifeActor,
} from "../daily-life.utils";
import { TrashServices } from "@/server/modules/settings/trash/trash.services";
import { JournalRepository as Repo, type JournalRow } from "./journal.repository";
import type { DayMoodDto, JournalDto } from "./journal.type";

const toJournalDto = (row: JournalRow, mood: MoodType | null): JournalDto => ({
    id: row.id,
    date: toDateOnly(row.date),
    title: row.title,
    content: row.content,
    highlights: row.highlights,
    gratitude: row.gratitude,
    lessons: row.lessons,
    mood,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
});

export class JournalServices {
    /** The most recent entries (newest first), each with the mood of its day. */
    static async list(actor: DailyLifeActor): Promise<JournalDto[]> {
        const rows = await Repo.findRecent(actor.userId, JOURNAL_LIST_LIMIT);
        const moods = await Repo.findMoods(actor.userId, rows.map((row) => row.date));
        const moodByDate = new Map(moods.map((m) => [toDateOnly(m.date), m.mood]));
        return rows.map((row) => toJournalDto(row, moodByDate.get(toDateOnly(row.date)) ?? null));
    }

    /** The entry of one day, or null when there is none. */
    static async getByDate(actor: DailyLifeActor, date: string): Promise<JournalDto | null> {
        const day = dateOnlyToDate(date);
        const [row, mood] = await Promise.all([
            Repo.findByDate(actor.userId, day),
            Repo.findMoodByDate(actor.userId, day),
        ]);
        return row ? toJournalDto(row, mood?.mood ?? null) : null;
    }

    /** The mood of one day, also when the day has no entry; `mood` is null when none was picked. */
    static async getMood(actor: DailyLifeActor, date: string): Promise<DayMoodDto> {
        const row = await Repo.findMoodByDate(actor.userId, dateOnlyToDate(date));
        return { date, mood: row?.mood ?? null };
    }

    /** Sets or replaces the mood of the day. The entry of the day is not touched. */
    static async saveMood(actor: DailyLifeActor, input: ZodValidationSaveMood): Promise<DayMoodDto> {
        const row = await Repo.upsertMood(actor.userId, dateOnlyToDate(input.date), input.mood);
        return { date: toDateOnly(row.date), mood: row.mood };
    }

    /** Creates or replaces the entry of the day and its mood, in one transaction. */
    static async save(actor: DailyLifeActor, input: ZodValidationSaveJournal): Promise<JournalDto> {
        const day = dateOnlyToDate(input.date);
        return Repo.transaction(async (db) => {
            const row = await Repo.upsert(
                actor.userId,
                day,
                {
                    title: emptyToNull(input.title),
                    content: input.content,
                    highlights: emptyToNull(input.highlights),
                    gratitude: emptyToNull(input.gratitude),
                    lessons: emptyToNull(input.lessons),
                },
                db
            );

            if (input.mood) await Repo.upsertMood(actor.userId, day, input.mood, db);
            else await Repo.deleteMood(actor.userId, day, db);

            return toJournalDto(row, input.mood ?? null);
        });
    }

    /**
     * Moves the entry of the day and the mood picked with it to the trash (restorable for
     * TRASH_RETENTION_DAYS). `trashItemId` lets the client offer "Undo".
     */
    static async remove(actor: DailyLifeActor, date: string): Promise<{ date: string; trashItemId: string }> {
        const trashItemId = await TrashServices.trash(actor.userId, "journalDay", date);
        if (!trashItemId) return dailyLifeError(actor, "journalNotFound", "NOT_FOUND");
        return { date, trashItemId };
    }
}
