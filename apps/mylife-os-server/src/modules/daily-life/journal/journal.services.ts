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
import { JournalRepository as Repo, type JournalRow, type MoodRow } from "./journal.repository";
import type { DayMoodDto, JournalDto } from "./journal.type";

/** The moods of a day. A row whose list does not start with its mood was saved before the list existed. */
const moodsOf = (row: Pick<MoodRow, "mood" | "moods"> | null | undefined): MoodType[] => {
    if (!row) return [];
    return row.moods[0] === row.mood ? row.moods : [row.mood];
};

const toJournalDto = (row: JournalRow, moods: MoodType[]): JournalDto => ({
    id: row.id,
    date: toDateOnly(row.date),
    title: row.title,
    content: row.content,
    highlights: row.highlights,
    gratitude: row.gratitude,
    lessons: row.lessons,
    mood: moods[0] ?? null,
    moods,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
});

export class JournalServices {
    /** The most recent entries (newest first), each with the moods of its day. */
    static async list(actor: DailyLifeActor): Promise<JournalDto[]> {
        const rows = await Repo.findRecent(actor.userId, JOURNAL_LIST_LIMIT);
        const moods = await Repo.findMoods(actor.userId, rows.map((row) => row.date));
        const moodsByDate = new Map(moods.map((m) => [toDateOnly(m.date), moodsOf(m)]));
        return rows.map((row) => toJournalDto(row, moodsByDate.get(toDateOnly(row.date)) ?? []));
    }

    /** The entry of one day, or null when there is none. */
    static async getByDate(actor: DailyLifeActor, date: string): Promise<JournalDto | null> {
        const day = dateOnlyToDate(date);
        const [row, mood] = await Promise.all([
            Repo.findByDate(actor.userId, day),
            Repo.findMoodByDate(actor.userId, day),
        ]);
        return row ? toJournalDto(row, moodsOf(mood)) : null;
    }

    /** The moods of one day, also when the day has no entry; `mood` is null when none was picked. */
    static async getMood(actor: DailyLifeActor, date: string): Promise<DayMoodDto> {
        const moods = moodsOf(await Repo.findMoodByDate(actor.userId, dateOnlyToDate(date)));
        return { date, mood: moods[0] ?? null, moods };
    }

    /** Sets the only mood of the day, replacing what was picked before. The entry of the day is not touched. */
    static async saveMood(actor: DailyLifeActor, input: ZodValidationSaveMood): Promise<DayMoodDto> {
        const row = await Repo.upsertMoods(actor.userId, dateOnlyToDate(input.date), [input.mood]);
        return { date: toDateOnly(row.date), mood: row.mood, moods: moodsOf(row) };
    }

    /** Creates or replaces the entry of the day and its moods, in one transaction. */
    static async save(actor: DailyLifeActor, input: ZodValidationSaveJournal): Promise<JournalDto> {
        const day = dateOnlyToDate(input.date);
        // A client from before `moods` sends one mood.
        const moods = input.moods ?? (input.mood ? [input.mood] : []);
        const [first, ...others] = moods;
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

            if (first) await Repo.upsertMoods(actor.userId, day, [first, ...others], db);
            else await Repo.deleteMood(actor.userId, day, db);

            return toJournalDto(row, moods);
        });
    }

    /**
     * Moves the entry of the day and the moods picked with it to the trash (restorable for
     * TRASH_RETENTION_DAYS). `trashItemId` lets the client offer "Undo".
     */
    static async remove(actor: DailyLifeActor, date: string): Promise<{ date: string; trashItemId: string }> {
        const trashItemId = await TrashServices.trash(actor.userId, "journalDay", date);
        if (!trashItemId) return dailyLifeError(actor, "journalNotFound", "NOT_FOUND");
        return { date, trashItemId };
    }
}
