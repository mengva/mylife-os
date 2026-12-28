import { prisma } from "@/server/config/config.db";
import type { MoodType, Prisma } from "@/server/generated/client";

type DbClient = Prisma.TransactionClient | typeof prisma;

export const JOURNAL_SELECT = {
    id: true,
    date: true,
    title: true,
    content: true,
    highlights: true,
    gratitude: true,
    lessons: true,
    createdAt: true,
    updatedAt: true,
} satisfies Prisma.DailyJournalSelect;

export type JournalRow = Prisma.DailyJournalGetPayload<{ select: typeof JOURNAL_SELECT }>;

const MOOD_SELECT = { date: true, mood: true, moods: true } satisfies Prisma.DailyMoodSelect;

export type MoodRow = Prisma.DailyMoodGetPayload<{ select: typeof MOOD_SELECT }>;

export type JournalData = Pick<
    Prisma.DailyJournalUncheckedCreateInput,
    "title" | "content" | "highlights" | "gratitude" | "lessons"
>;

export class JournalRepository {
    /** Newest entries first. */
    static findRecent(userId: string, limit: number) {
        return prisma.dailyJournal.findMany({
            where: { userId },
            orderBy: { date: "desc" },
            take: limit,
            select: JOURNAL_SELECT,
        });
    }

    static findByDate(userId: string, date: Date, db: DbClient = prisma) {
        return db.dailyJournal.findUnique({ where: { userId_date: { userId, date } }, select: JOURNAL_SELECT });
    }

    static findMoods(userId: string, dates: Date[]) {
        if (dates.length === 0) return Promise.resolve([] as MoodRow[]);
        return prisma.dailyMood.findMany({ where: { userId, date: { in: dates } }, select: MOOD_SELECT });
    }

    static findMoodByDate(userId: string, date: Date, db: DbClient = prisma) {
        return db.dailyMood.findUnique({ where: { userId_date: { userId, date } }, select: MOOD_SELECT });
    }

    /** One entry per user and day. */
    static upsert(userId: string, date: Date, data: JournalData, db: DbClient = prisma) {
        return db.dailyJournal.upsert({
            where: { userId_date: { userId, date } },
            create: { userId, date, ...data },
            update: data,
            select: JOURNAL_SELECT,
        });
    }

    /** Replaces the moods of the day; the first one is its main mood. */
    static upsertMoods(userId: string, date: Date, moods: [MoodType, ...MoodType[]], db: DbClient = prisma) {
        const data = { mood: moods[0], moods };
        return db.dailyMood.upsert({
            where: { userId_date: { userId, date } },
            create: { userId, date, ...data },
            update: data,
            select: MOOD_SELECT,
        });
    }

    static deleteMood(userId: string, date: Date, db: DbClient = prisma) {
        return db.dailyMood.deleteMany({ where: { userId, date } });
    }

    static transaction<T>(handler: (db: Prisma.TransactionClient) => Promise<T>) {
        return prisma.$transaction(handler);
    }
}
