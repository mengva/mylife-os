import { prisma } from "@/server/config/config.db";
import { PROFILE_SELECT } from "../profile/profile.repository";

// Reads every record a user owns, by section. Only the user's own rows are read
// (`where: { userId }`); credentials, sessions, devices, tokens and audit logs are never exported.

const own = (userId: string) => ({ where: { userId } });

/** Describes an audio file. The file itself and its storage key are not exported. */
const AUDIO_FILE = { select: { fileName: true, mimeType: true, sizeBytes: true, durationSeconds: true } };

/** Describes a receipt; like audio, without the file. */
const RECEIPTS = {
    select: { id: true, createdAt: true, asset: { select: { fileName: true, mimeType: true, sizeBytes: true } } },
    orderBy: { createdAt: "asc" as const },
};

export class BackupRepository {
    static async readProfile(userId: string) {
        const [user, preferences] = await Promise.all([
            prisma.user.findFirst({ where: { id: userId, deletedAt: null }, select: PROFILE_SELECT }),
            prisma.userSetting.findUnique({
                where: { userId },
                select: {
                    currencyCode: true,
                    locale: true,
                    timezone: true,
                    dateFormat: true,
                    theme: true,
                    weekStartsOn: true,
                },
            }),
        ]);
        return { user, preferences };
    }

    static async readDailyLife(userId: string) {
        const [activityCategories, activities, journals, moods] = await Promise.all([
            prisma.activityCategory.findMany(own(userId)),
            prisma.activity.findMany({ ...own(userId), orderBy: { startAt: "asc" } }),
            prisma.dailyJournal.findMany({
                ...own(userId),
                include: { journalSongs: { select: { songId: true, createdAt: true } } },
                orderBy: { date: "asc" },
            }),
            prisma.dailyMood.findMany({ ...own(userId), orderBy: { date: "asc" } }),
        ]);
        return { activityCategories, activities, journals, moods };
    }

    static async readPersonalGrowth(userId: string) {
        const [goals, habits, learningRecords] = await Promise.all([
            prisma.goal.findMany({ ...own(userId), include: { progressLogs: true } }),
            prisma.habit.findMany({ ...own(userId), include: { logs: true } }),
            prisma.learningRecord.findMany({ ...own(userId), orderBy: { learnedAt: "asc" } }),
        ]);
        return { goals, habits, learningRecords };
    }

    static async readFinance(userId: string) {
        const [accounts, categories, monthlyBudgets, transactions, transfers, recurringExpenses, savingsGoals, debts, contacts] =
            await Promise.all([
                prisma.financeAccount.findMany(own(userId)),
                prisma.category.findMany(own(userId)),
                prisma.monthlyBudget.findMany({ ...own(userId), include: { categoryBudgets: true } }),
                prisma.transaction.findMany({ ...own(userId), include: { attachments: RECEIPTS }, orderBy: { transactionAt: "asc" } }),
                prisma.transfer.findMany({ ...own(userId), orderBy: { transferredAt: "asc" } }),
                prisma.recurringExpense.findMany({ ...own(userId), include: { logs: true } }),
                prisma.savingsGoal.findMany({ ...own(userId), include: { contributions: true } }),
                prisma.debt.findMany({ ...own(userId), include: { payments: true } }),
                prisma.contact.findMany(own(userId)),
            ]);
        return { accounts, categories, monthlyBudgets, transactions, transfers, recurringExpenses, savingsGoals, debts, contacts };
    }

    static async readMusic(userId: string) {
        const [songs, playlists, folders] = await Promise.all([
            prisma.song.findMany({ ...own(userId), include: { versions: true, audios: { include: { asset: AUDIO_FILE } } } }),
            prisma.playlist.findMany({ ...own(userId), include: { items: true } }),
            prisma.songFolder.findMany(own(userId)),
        ]);
        return { songs, playlists, folders };
    }

    /** Record counts per section, for the backup page. */
    static async countAll(userId: string) {
        const w = own(userId);
        const [
            activityCategories,
            activities,
            journals,
            moods,
            goals,
            habits,
            learningRecords,
            accounts,
            categories,
            monthlyBudgets,
            transactions,
            transfers,
            recurringExpenses,
            savingsGoals,
            debts,
            contacts,
            songs,
            playlists,
            songFolders,
        ] = await prisma.$transaction([
            prisma.activityCategory.count(w),
            prisma.activity.count(w),
            prisma.dailyJournal.count(w),
            prisma.dailyMood.count(w),
            prisma.goal.count(w),
            prisma.habit.count(w),
            prisma.learningRecord.count(w),
            prisma.financeAccount.count(w),
            prisma.category.count(w),
            prisma.monthlyBudget.count(w),
            prisma.transaction.count(w),
            prisma.transfer.count(w),
            prisma.recurringExpense.count(w),
            prisma.savingsGoal.count(w),
            prisma.debt.count(w),
            prisma.contact.count(w),
            prisma.song.count(w),
            prisma.playlist.count(w),
            prisma.songFolder.count(w),
        ]);
        return {
            profile: 1,
            dailyLife: activityCategories + activities + journals + moods,
            personalGrowth: goals + habits + learningRecords,
            finance:
                accounts + categories + monthlyBudgets + transactions + transfers + recurringExpenses + savingsGoals + debts + contacts,
            music: songs + playlists + songFolders,
        };
    }
}
