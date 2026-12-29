import type { TrashEntity } from "@workspace/shared/schema/settings";
import { settingsError } from "../settings.utils";
import {
    accountHandler,
    categoryBudgetHandler,
    categoryHandler,
    contactHandler,
    debtHandler,
    debtPaymentHandler,
    receiptHandler,
    recurringExpenseHandler,
    savingsContributionHandler,
    savingsGoalHandler,
} from "./trash.handlers.finance";
import { galleryItemHandler } from "./trash.handlers.gallery";
import { activityHandler, goalHandler, habitHandler, learningHandler } from "./trash.handlers.life";
import { audioHandler, playlistHandler, songHandler } from "./trash.handlers.music";
import {
    accountCurrenciesOf,
    accountsExist,
    accountsKeepCurrency,
    attachmentFiles,
    dateOnlyToDate,
    insertTransactions,
    releaseAttachmentFiles,
    toDateOnly,
    toTransactionSnapshot,
    TRANSACTION_INCLUDE,
} from "./trash.handlers.shared";
import type {
    JournalDaySnapshot,
    TrashHandler,
    TransactionSnapshot,
    TransferSnapshot,
} from "./trash.type";

// One handler per kind of data. capture() copies the rows and deletes them exactly like the
// module did before (same cascades); restore() puts them back with their original ids.

const EXCERPT_LENGTH = 140;

/** A journal day: the entry, its linked songs and the moods picked with it. `ref` = "YYYY-MM-DD". */
export const journalDayHandler: TrashHandler<JournalDaySnapshot> = {
    entity: "journalDay",

    async capture(db, userId, ref) {
        const date = dateOnlyToDate(ref);
        const found = await db.dailyJournal.findUnique({
            where: { userId_date: { userId, date } },
            include: { journalSongs: { select: { songId: true, createdAt: true } } },
        });
        if (!found) return null;
        const mood = await db.dailyMood.findUnique({ where: { userId_date: { userId, date } } });

        // Same as before: the entry (its song links go by cascade) and the mood of the day.
        await db.dailyJournal.delete({ where: { id: found.id } });
        if (mood) await db.dailyMood.delete({ where: { id: mood.id } });

        const { journalSongs, ...journal } = found;
        return {
            entityId: journal.id,
            summary: {
                date: ref,
                title: journal.title,
                excerpt: journal.content.replace(/\s+/g, " ").trim().slice(0, EXCERPT_LENGTH),
                mood: mood?.mood ?? null,
            },
            snapshot: { journal, songs: journalSongs, mood },
        };
    },

    async restore(db, actor, { journal, songs, mood }) {
        const where = { userId_date: { userId: actor.userId, date: journal.date } };
        // One after the other: both run on the same database transaction.
        const entry = await db.dailyJournal.findUnique({ where, select: { id: true } });
        const dayMood = await db.dailyMood.findUnique({ where, select: { id: true } });
        // Never overwrite what the user wrote since: they decide which entry to keep.
        if (entry) settingsError(actor, "trashRestoreJournalExists", "CONFLICT");

        await db.dailyJournal.create({ data: { ...journal, userId: actor.userId } });
        // A mood picked since (without writing an entry) stays; the old one is dropped.
        if (mood && !dayMood) {
            await db.dailyMood.create({ data: { ...mood, moods: mood.moods ?? [mood.mood], userId: actor.userId } });
        }

        // Songs deleted since are left out.
        if (songs.length > 0) {
            const existing = await db.song.findMany({
                where: { id: { in: songs.map((song) => song.songId) }, userId: actor.userId },
                select: { id: true },
            });
            const kept = new Set(existing.map((song) => song.id));
            const links = songs.filter((song) => kept.has(song.songId)).map((song) => ({ ...song, journalId: journal.id }));
            if (links.length > 0) await db.journalSong.createMany({ data: links, skipDuplicates: true });
        }
    },
};

/** A finance transaction (`ref` = its id). Debt-payment transactions never get here (blocked before). */
export const transactionHandler: TrashHandler<TransactionSnapshot> = {
    entity: "transaction",

    async capture(db, userId, ref) {
        const found = await db.transaction.findFirst({ where: { id: ref, userId }, include: TRANSACTION_INCLUDE });
        if (!found) return null;

        // Same as before: attachments go by cascade; the savings / recurring links are cleared.
        await db.transaction.delete({ where: { id: found.id } });
        const snapshot = toTransactionSnapshot(found);
        await releaseAttachmentFiles(db, [snapshot]);

        return {
            entityId: found.id,
            summary: {
                type: found.type,
                amount: Number(found.amount),
                currencyCode: found.account.currencyCode,
                accountName: found.account.name,
                categoryName: found.category?.name ?? null,
                note: found.note,
                date: toDateOnly(found.transactionAt),
            },
            snapshot,
        };
    },

    async restore(db, actor, snapshot) {
        if (!(await accountsExist(db, actor.userId, [snapshot.transaction.accountId]))) {
            settingsError(actor, "trashRestoreAccountMissing", "CONFLICT");
        }
        if (!(await accountsKeepCurrency(db, actor.userId, accountCurrenciesOf([snapshot])))) {
            settingsError(actor, "trashRestoreCurrencyChanged", "CONFLICT");
        }
        await insertTransactions(db, actor.userId, [snapshot]);
    },

    files: (snapshot) => attachmentFiles([snapshot]),
};

/** A transfer between two accounts (`ref` = its id). */
export const transferHandler: TrashHandler<TransferSnapshot> = {
    entity: "transfer",

    async capture(db, userId, ref) {
        const found = await db.transfer.findFirst({
            where: { id: ref, userId },
            include: {
                fromAccount: { select: { name: true, currencyCode: true } },
                toAccount: { select: { name: true, currencyCode: true } },
            },
        });
        if (!found) return null;

        await db.transfer.delete({ where: { id: found.id } });

        const { fromAccount, toAccount, ...transfer } = found;
        return {
            entityId: transfer.id,
            summary: {
                amount: Number(transfer.amount),
                toAmount: transfer.toAmount === null ? null : Number(transfer.toAmount),
                fromAccountName: fromAccount.name,
                fromCurrencyCode: fromAccount.currencyCode,
                toAccountName: toAccount.name,
                toCurrencyCode: toAccount.currencyCode,
                note: transfer.note,
                date: toDateOnly(transfer.transferredAt),
            },
            snapshot: {
                transfer: { ...transfer, exchangeRate: transfer.exchangeRate?.toString() ?? null },
                fromCurrencyCode: fromAccount.currencyCode,
                toCurrencyCode: toAccount.currencyCode,
            },
        };
    },

    async restore(db, actor, { transfer, fromCurrencyCode, toCurrencyCode }) {
        if (!(await accountsExist(db, actor.userId, [transfer.fromAccountId, transfer.toAccountId]))) {
            settingsError(actor, "trashRestoreTransferAccountMissing", "CONFLICT");
        }
        const accounts = [
            { accountId: transfer.fromAccountId, currencyCode: fromCurrencyCode },
            { accountId: transfer.toAccountId, currencyCode: toCurrencyCode },
        ];
        if (!(await accountsKeepCurrency(db, actor.userId, accounts))) {
            settingsError(actor, "trashRestoreCurrencyChanged", "CONFLICT");
        }
        await db.transfer.create({ data: { ...transfer, userId: actor.userId } });
    },
};

/** Every kind of data the trash can hold. A new kind only needs a handler here. */
export const TRASH_HANDLERS: Record<TrashEntity, TrashHandler<unknown>> = {
    journalDay: journalDayHandler,
    transaction: transactionHandler,
    transfer: transferHandler,
    account: accountHandler,
    category: categoryHandler,
    debt: debtHandler,
    savingsGoal: savingsGoalHandler,
    activity: activityHandler,
    goal: goalHandler,
    habit: habitHandler,
    learning: learningHandler,
    categoryBudget: categoryBudgetHandler,
    debtPayment: debtPaymentHandler,
    savingsContribution: savingsContributionHandler,
    recurringExpense: recurringExpenseHandler,
    song: songHandler,
    playlist: playlistHandler,
    audio: audioHandler,
    contact: contactHandler,
    receipt: receiptHandler,
    galleryItem: galleryItemHandler,
};
