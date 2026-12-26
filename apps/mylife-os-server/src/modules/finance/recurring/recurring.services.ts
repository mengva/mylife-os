import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";
import { AppError } from "@/server/utils/util.errors";
import {
    DEFAULT_CURRENCY_CODE,
    getRecurringValidation,
    type ZodValidationCreateRecurring,
    type ZodValidationDeleteRecurring,
    type ZodValidationListRecurring,
    type ZodValidationListRecurringHistory,
    type ZodValidationRecordRecurring,
    type ZodValidationRecordRecurringAgain,
    type ZodValidationSkipRecurring,
    type ZodValidationUpdateRecurring,
} from "@workspace/shared/schema/finance";
import { TrashServices } from "@/server/modules/settings/trash/trash.services";
import { FinanceAccountsServices } from "../accounts/accounts.services";
import { FinanceTransactionsServices } from "../transactions/transactions.services";
import {
    dateOnlyToDate,
    dateOnlyToTimestamp,
    emptyToNull,
    financeError,
    optionalDateOnly,
    requireCurrencyAmounts,
    requireOfferedCurrency,
    requireOtherAmount,
    toCategoryColorToken,
    toDateOnly,
    toDecimalAmount,
    toNumberAmount,
    userToday,
    type FinanceActor,
} from "../finance.utils";
import { FinanceRecurringRepository as Repo, type RecurringLogRow, type RecurringRow } from "./recurring.repository";
import type { RecurringDto, RecurringHistoryDto, RecurringLogDto, RecurringRecordedDto } from "./recurring.type";
import { addDays, firstDueFrom } from "./recurring.utils";

const dateKey = (value: Date): string => value.toISOString().slice(0, 10);
/** The calendar day of a due date (stored at 12:00 UTC). */
const dueDay = (value: Date): Date => dateOnlyToDate(dateKey(value));
const toDueAt = (day: Date): Date => dateOnlyToTimestamp(dateKey(day));

/** True when no due date is left: the next one would come after the end date. */
const hasEnded = (nextDueAt: Date, endDate: Date | null): boolean => endDate !== null && dueDay(nextDueAt) > endDate;

const toDto = (row: RecurringRow): RecurringDto => ({
    id: row.id,
    title: row.title,
    type: row.type,
    amount: toNumberAmount(row.amount),
    currencyCode: row.currencyCode,
    interval: row.interval,
    startDate: dateKey(row.startDate),
    endDate: toDateOnly(row.endDate),
    nextDueDate: hasEnded(row.nextDueAt, row.endDate) ? null : dateKey(row.nextDueAt),
    isActive: row.isActive,
    account: row.account,
    category: row.category && { ...row.category, color: toCategoryColorToken(row.category.color) },
    createdAt: row.createdAt.toISOString(),
});

const toLogDto = (row: RecurringLogRow): RecurringLogDto => ({
    id: row.id,
    dueDate: dateKey(row.dueAt),
    transaction: row.transaction && {
        id: row.transaction.id,
        amount: toNumberAmount(row.transaction.amount),
        currencyCode: row.transaction.account.currencyCode,
        accountName: row.transaction.account.name,
        transactionAt: dateKey(row.transaction.transactionAt),
    },
});

type RecordInput = Pick<ZodValidationRecordRecurring, "accountId" | "amount" | "accountAmount" | "transactionAt" | "note">;

export class FinanceRecurringServices {
    static async list(actor: FinanceActor, input: ZodValidationListRecurring): Promise<RecurringDto[]> {
        const rows = await Repo.findMany(actor.userId, input.includeInactive ?? true);
        return rows.map(toDto);
    }

    private static async requireItem(actor: FinanceActor, recurringExpenseId: string): Promise<RecurringRow> {
        const item = await Repo.findById(actor.userId, recurringExpenseId);
        if (!item) return financeError(actor, "recurringNotFound", "NOT_FOUND");
        return item;
    }

    /** A start date in the past gives no overdue dues: the item starts at its first due date from today. */
    static async create(actor: FinanceActor, input: ZodValidationCreateRecurring): Promise<RecurringDto> {
        const currencyCode = input.currencyCode ?? DEFAULT_CURRENCY_CODE;
        requireCurrencyAmounts(actor, currencyCode, [input.amount]);
        if (input.accountId) await FinanceAccountsServices.requireAccount(actor, input.accountId, { active: true });
        const { categoryId } = await FinanceTransactionsServices.resolveCategory(actor, input.categoryId ?? null, input.type, true);

        const startDate = dateOnlyToDate(input.startDate);
        const row = await Repo.create({
            userId: actor.userId,
            title: input.title,
            type: input.type,
            amount: toDecimalAmount(input.amount),
            currencyCode,
            categoryId,
            accountId: input.accountId ?? null,
            interval: input.interval,
            startDate,
            endDate: optionalDateOnly(input.endDate) ?? null,
            nextDueAt: toDueAt(firstDueFrom(startDate, input.interval, userToday(input.timezoneOffset))),
        });
        return toDto(row);
    }

    /** Changes the item and its future due dates. Transactions already recorded stay as they are. */
    static async update(actor: FinanceActor, input: ZodValidationUpdateRecurring): Promise<RecurringDto> {
        const current = await this.requireItem(actor, input.recurringExpenseId);

        const currencyCode = input.currencyCode ?? current.currencyCode;
        if (currencyCode !== current.currencyCode) {
            requireOfferedCurrency(actor, currencyCode);
            // 100,000 kip must not become 100,000 dollars: the amount is entered again.
            if (input.amount === undefined) return financeError(actor, "recurringAmountRequired", "BAD_REQUEST");
        }
        requireCurrencyAmounts(actor, currencyCode, [input.amount ?? toNumberAmount(current.amount)]);

        // An account or category archived since stays; a new choice must be active.
        if (input.accountId && input.accountId !== current.accountId) {
            await FinanceAccountsServices.requireAccount(actor, input.accountId, { active: true });
        }
        const type = input.type ?? current.type;
        const nextCategoryId = input.categoryId === undefined ? current.categoryId : input.categoryId;
        if (nextCategoryId !== current.categoryId || type !== current.type) {
            await FinanceTransactionsServices.resolveCategory(actor, nextCategoryId, type, nextCategoryId !== current.categoryId);
        }

        const interval = input.interval ?? current.interval;
        const startDate = input.startDate ? dateOnlyToDate(input.startDate) : current.startDate;
        const endDate = input.endDate === undefined ? current.endDate : (optionalDateOnly(input.endDate) ?? null);
        if (endDate && endDate < startDate) {
            // Same rule as the shared schema, checked again on the merged values.
            throw new AppError(getRecurringValidation(actor.locale).endBeforeStartMessage, "BAD_REQUEST");
        }
        const nextDueAt = await this.dueAfterUpdate(current, {
            interval,
            startDate,
            endDate,
            isActive: input.isActive ?? current.isActive,
            today: userToday(input.timezoneOffset),
        });

        return prisma.$transaction(async (tx) => {
            if (nextDueAt && !(await Repo.moveDue(current.id, current.nextDueAt, nextDueAt, tx))) {
                return financeError(actor, "recurringDueHandled", "CONFLICT");
            }
            const row = await Repo.update(
                current.id,
                {
                    title: input.title,
                    type: input.type,
                    amount: input.amount === undefined ? undefined : toDecimalAmount(input.amount),
                    currencyCode: input.currencyCode,
                    categoryId: input.categoryId,
                    accountId: input.accountId,
                    interval: input.interval,
                    startDate: input.startDate === undefined ? undefined : startDate,
                    endDate: input.endDate === undefined ? undefined : endDate,
                    isActive: input.isActive,
                },
                tx
            );
            return toDto(row);
        });
    }

    /**
     * The next due date after an update, or null when the update does not touch it.
     * - Resumed (after a pause, or an end date moved later): from today, never backwards.
     * - Other schedule: an overdue date stays overdue, counted with the new schedule.
     * A date already recorded or skipped never comes back.
     */
    private static async dueAfterUpdate(
        current: RecurringRow,
        next: Pick<RecurringRow, "interval" | "startDate" | "endDate" | "isActive"> & { today: Date }
    ): Promise<Date | null> {
        const endChanged = toDateOnly(next.endDate) !== toDateOnly(current.endDate);
        const resumed = next.isActive && (!current.isActive || (endChanged && hasEnded(current.nextDueAt, current.endDate)));
        const rescheduled = next.interval !== current.interval || dateKey(next.startDate) !== dateKey(current.startDate);
        if (!resumed && !rescheduled) return null;

        const due = dueDay(current.nextDueAt);
        let from = !resumed && due < next.today ? due : next.today;
        const lastHandled = await Repo.findLastHandled(current.id);
        if (lastHandled && dueDay(lastHandled) >= from) from = addDays(dueDay(lastHandled), 1);
        return toDueAt(firstDueFrom(next.startDate, next.interval, from));
    }

    /** Moves the item to the trash with its history; its transactions stay. `trashItemId` lets the client offer "Undo". */
    static async remove(
        actor: FinanceActor,
        input: ZodValidationDeleteRecurring
    ): Promise<{ id: string; trashItemId: string }> {
        const item = await this.requireItem(actor, input.recurringExpenseId);
        const trashItemId = await TrashServices.trash(actor.userId, "recurringExpense", item.id);
        if (!trashItemId) return financeError(actor, "recurringNotFound", "NOT_FOUND");
        return { id: item.id, trashItemId };
    }

    /** The item, when `dueDate` is the one waiting to be handled. */
    private static async requireDue(actor: FinanceActor, recurringExpenseId: string, dueDate: string): Promise<RecurringRow> {
        const item = await this.requireItem(actor, recurringExpenseId);
        if (!item.isActive) return financeError(actor, "recurringPaused", "BAD_REQUEST");
        if (dateKey(item.nextDueAt) !== dueDate) return financeError(actor, "recurringDueHandled", "CONFLICT");
        if (hasEnded(item.nextDueAt, item.endDate)) return financeError(actor, "recurringEnded", "BAD_REQUEST");
        return item;
    }

    /** Moves the item to its next due date, or refuses when another request handled this one first. */
    private static async advance(actor: FinanceActor, item: RecurringRow, tx: Prisma.TransactionClient): Promise<Date> {
        const next = toDueAt(firstDueFrom(item.startDate, item.interval, addDays(dueDay(item.nextDueAt), 1)));
        if (!(await Repo.moveDue(item.id, item.nextDueAt, next, tx))) {
            return financeError(actor, "recurringDueHandled", "CONFLICT");
        }
        return next;
    }

    /** The transaction of one due date, checked like one entered by hand. */
    private static async buildTransaction(actor: FinanceActor, item: RecurringRow, input: RecordInput) {
        const accountId = input.accountId ?? item.accountId;
        if (!accountId) return financeError(actor, "recurringAccountRequired", "BAD_REQUEST");
        const account = await FinanceAccountsServices.requireAccount(actor, accountId, { active: true });
        const { categoryId, bucket } = await FinanceTransactionsServices.resolveCategory(actor, item.categoryId, item.type, true);

        const amount = input.amount ?? toNumberAmount(item.amount);
        const accountAmount = requireOtherAmount(
            actor,
            { currencyCode: item.currencyCode, amount },
            { currencyCode: account.currencyCode, amount: input.accountAmount },
            getRecurringValidation(actor.locale).recurringAccountAmountRequiredMessage
        );
        return {
            account,
            data: {
                userId: actor.userId,
                accountId: account.id,
                categoryId,
                type: item.type,
                bucket,
                amount: toDecimalAmount(accountAmount ?? amount),
                note: emptyToNull(input.note) ?? item.title,
                transactionAt: dateOnlyToTimestamp(input.transactionAt),
            },
        };
    }

    /** Creates the transaction of the waiting due date and moves the item to the next one. */
    static async record(actor: FinanceActor, input: ZodValidationRecordRecurring): Promise<RecurringRecordedDto> {
        const item = await this.requireDue(actor, input.recurringExpenseId, input.dueDate);
        const { data } = await this.buildTransaction(actor, item, input);

        return prisma.$transaction(async (tx) => {
            // First, so a second click waits here and then finds the date handled.
            const nextDueAt = await this.advance(actor, item, tx);
            const transaction = await Repo.createTransaction(data, tx);
            await Repo.createLog({ recurringExpenseId: item.id, dueAt: item.nextDueAt, transactionId: transaction.id }, tx);
            const row = await Repo.update(item.id, { lastGeneratedAt: new Date() }, tx);
            return { item: toDto({ ...row, nextDueAt }), transactionId: transaction.id };
        });
    }

    /** Moves the item to its next due date without a transaction. The history keeps the skipped date. */
    static async skip(actor: FinanceActor, input: ZodValidationSkipRecurring): Promise<RecurringDto> {
        const item = await this.requireDue(actor, input.recurringExpenseId, input.dueDate);
        return prisma.$transaction(async (tx) => {
            const nextDueAt = await this.advance(actor, item, tx);
            await Repo.createLog({ recurringExpenseId: item.id, dueAt: item.nextDueAt, transactionId: null }, tx);
            return toDto({ ...item, nextDueAt });
        });
    }

    static async history(actor: FinanceActor, input: ZodValidationListRecurringHistory): Promise<RecurringHistoryDto> {
        const item = await this.requireItem(actor, input.recurringExpenseId);
        const [rows, total] = await Repo.findLogs(item.id, input.page, input.limit);
        return { items: rows.map(toLogDto), total, page: input.page, limit: input.limit };
    }

    /** Records a past due date that has no transaction (skipped, or its transaction was deleted). The next due date stays. */
    static async recordAgain(actor: FinanceActor, input: ZodValidationRecordRecurringAgain): Promise<RecurringLogDto> {
        const log = await Repo.findLog(actor.userId, input.recurringExpenseLogId);
        if (!log) return financeError(actor, "recurringLogNotFound", "NOT_FOUND");
        if (log.transactionId) return financeError(actor, "recurringDueHandled", "CONFLICT");
        const { account, data } = await this.buildTransaction(actor, log.recurringExpense, input);

        return prisma.$transaction(async (tx) => {
            const transaction = await Repo.createTransaction(data, tx);
            if (!(await Repo.linkTransaction(log.id, transaction.id, tx))) {
                return financeError(actor, "recurringDueHandled", "CONFLICT");
            }
            return toLogDto({ id: log.id, dueAt: log.dueAt, transaction: { ...transaction, account } });
        });
    }
}
