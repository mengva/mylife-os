import type {
    Activity,
    Category,
    CategoryBudget,
    DailyJournal,
    DailyMood,
    Debt,
    DebtPayment,
    FinanceAccount,
    Goal,
    GoalProgressLog,
    Habit,
    HabitLog,
    LearningRecord,
    Prisma,
    RecurringExpense,
    RecurringExpenseLog,
    SavingsContribution,
    SavingsGoal,
    Transaction,
    TransactionAttachment,
    Transfer,
} from "@/server/generated/client";
import type { TrashEntity } from "@workspace/shared/schema/settings";
import type { LegacyFile } from "@/server/modules/media/media.repository";
import type { SettingsActor } from "../settings.utils";

export type DbClient = Prisma.TransactionClient;

// ---------------------------------------------------------------------------
// Summaries: plain JSON the trash list shows (the client formats and translates it)
// ---------------------------------------------------------------------------

export interface JournalDaySummary {
    date: string;
    title: string | null;
    /** First characters of the entry. */
    excerpt: string;
    mood: string | null;
}

export interface TransactionSummary {
    type: string;
    amount: number;
    currencyCode: string;
    accountName: string;
    categoryName: string | null;
    note: string | null;
    date: string;
}

export interface TransferSummary {
    amount: number;
    toAmount: number | null;
    fromAccountName: string;
    fromCurrencyCode: string;
    toAccountName: string;
    toCurrencyCode: string;
    note: string | null;
    date: string;
}

export interface AccountSummary {
    name: string;
    type: string;
    currencyCode: string;
    openingBalance: number;
}

export interface CategorySummary {
    name: string;
    type: string;
    icon: string | null;
    color: string | null;
    /** Transactions that lost this category with the delete (they get it back on restore). */
    transactionCount: number;
}

export interface DebtSummary {
    direction: string;
    personName: string;
    title: string | null;
    /** Missing in items trashed before debts, savings and budgets had a currency: kip. */
    currencyCode?: string;
    principalAmount: number;
    paidAmount: number;
    paymentCount: number;
}

export interface SavingsGoalSummary {
    title: string;
    /** Missing in items trashed before debts, savings and budgets had a currency: kip. */
    currencyCode?: string;
    targetAmount: number;
    savedAmount: number;
    targetDate: string | null;
}

export interface ActivitySummary {
    title: string;
    /** ISO timestamp. */
    startAt: string;
    isAllDay: boolean;
    location: string | null;
    categoryName: string | null;
}

export interface GoalSummary {
    title: string;
    status: string;
    progress: number;
    targetDate: string | null;
}

export interface HabitSummary {
    name: string;
    icon: string | null;
    frequency: string;
    /** Days ticked, kept with the habit. */
    logCount: number;
}

export interface LearningSummary {
    title: string;
    topic: string | null;
    learnedAt: string;
    durationMinutes: number | null;
}

export interface CategoryBudgetSummary {
    categoryName: string;
    month: number;
    year: number;
    /** Missing in items trashed before debts, savings and budgets had a currency: kip. */
    currencyCode?: string;
    plannedAmount: number;
}

export interface DebtPaymentSummary {
    direction: string;
    personName: string;
    amount: number;
    paidAt: string;
    accountName: string;
    /** Currency of the debt, like the amount. */
    currencyCode: string;
}

export interface SavingsContributionSummary {
    goalTitle: string;
    /** Missing in items trashed before debts, savings and budgets had a currency: kip. */
    currencyCode?: string;
    /** Negative for a withdrawal. */
    amount: number;
    contributedAt: string;
    note: string | null;
}

export interface RecurringExpenseSummary {
    title: string;
    type: string;
    amount: number;
    currencyCode: string;
    interval: string;
    startDate: string;
    endDate: string | null;
}

export type TrashSummary =
    | JournalDaySummary
    | TransactionSummary
    | TransferSummary
    | AccountSummary
    | CategorySummary
    | DebtSummary
    | SavingsGoalSummary
    | ActivitySummary
    | GoalSummary
    | HabitSummary
    | LearningSummary
    | CategoryBudgetSummary
    | DebtPaymentSummary
    | SavingsContributionSummary
    | RecurringExpenseSummary;

// ---------------------------------------------------------------------------
// Snapshots: every row needed to restore, stored with superjson (BigInt, Decimal and Date survive)
// ---------------------------------------------------------------------------

export interface JournalDaySnapshot {
    journal: DailyJournal;
    /** Songs linked to the entry (deleted with it by cascade). */
    songs: { songId: string; createdAt: Date }[];
    mood: DailyMood | null;
}

/**
 * An attachment row as stored in a trash item. Items trashed before media phase 3 have no
 * assetId; until phase 4 every item also carried the file columns (fileName, storageKey, ...).
 */
export type TransactionAttachmentSnapshot = Omit<TransactionAttachment, "assetId"> & {
    assetId?: string;
} & Partial<Omit<LegacyFile, "isPrivate">>;

export interface TransactionSnapshot {
    transaction: Transaction;
    /** Currency of the account when it was deleted. Missing in version 1 items. */
    currencyCode?: string;
    /**
     * Attachment rows (deleted with it by cascade). Their files are released (DELETED) and kept
     * longer than the trash keeps items; restore puts them back to READY. Items trashed before
     * media phase 3 have no assetId: restore makes the asset from the row's file columns.
     */
    attachments: TransactionAttachmentSnapshot[];
    /** Rows whose link to the transaction was cleared (SetNull); linked again on restore. */
    savingsContributionId: string | null;
    recurringLogId: string | null;
}

export interface TransferSnapshot {
    /** exchangeRate as a string, so the Decimal survives JSON. */
    transfer: Omit<Transfer, "exchangeRate"> & { exchangeRate: string | null };
    /** Currencies of the two accounts when it was deleted. Missing in version 1 items. */
    fromCurrencyCode?: string;
    toCurrencyCode?: string;
}

// The ids below are rows whose link was cleared by the delete (SetNull).
// On restore each is linked again only if it still exists and is still unlinked.

export interface AccountSnapshot {
    account: FinanceAccount;
    recurringExpenseIds: string[];
    savingsGoalIds: string[];
    savingsContributionIds: string[];
}

export interface CategorySnapshot {
    category: Category;
    transactionIds: string[];
    recurringExpenseIds: string[];
    /** Budget lines of the category (deleted with it by cascade). */
    budgets: CategoryBudget[];
}

export interface DebtSnapshot {
    debt: Debt;
    /** Deleted with the debt by cascade. */
    payments: DebtPayment[];
    /** The transaction of each payment, deleted with the debt. */
    transactions: TransactionSnapshot[];
}

export interface SavingsGoalSnapshot {
    goal: SavingsGoal;
    /** Deleted with the goal by cascade. */
    contributions: SavingsContribution[];
    /** The transactions the contributions created, deleted with the goal. Missing in older items: none. */
    transactions?: TransactionSnapshot[];
}

export interface ActivitySnapshot {
    activity: Activity;
}

export interface GoalSnapshot {
    goal: Goal;
    /** Progress history (deleted with the goal by cascade). */
    progressLogs: GoalProgressLog[];
}

export interface HabitSnapshot {
    habit: Habit;
    /** Ticked days (deleted with the habit by cascade). */
    logs: HabitLog[];
}

export interface LearningSnapshot {
    record: LearningRecord;
}

export interface CategoryBudgetSnapshot {
    budget: CategoryBudget;
}

export interface DebtPaymentSnapshot {
    payment: DebtPayment;
    /** Currency of the debt when the payment was deleted. Missing in older items: kip. */
    debtCurrencyCode?: string;
    /** The transaction the payment created (deleted with it). */
    transaction: TransactionSnapshot;
}

export interface SavingsContributionSnapshot {
    contribution: SavingsContribution;
    /** Currency of the goal when the contribution was deleted. Missing in older items: kip. */
    goalCurrencyCode?: string;
    /** The transaction the contribution created (deleted with it). Missing without an account. */
    transaction?: TransactionSnapshot;
}

export interface RecurringExpenseSnapshot {
    recurringExpense: RecurringExpense;
    /** Handled due dates (deleted with the item by cascade). */
    logs: RecurringExpenseLog[];
}

/** Result of moving one delete action into the trash, before the trash row is written. */
export interface TrashCapture<S> {
    entityId: string;
    summary: TrashSummary;
    snapshot: S;
}

/**
 * How one kind of data is moved into and out of the trash. Both run inside the same
 * database transaction as the trash row, so a delete or restore is all-or-nothing.
 */
export interface TrashHandler<S> {
    entity: TrashEntity;
    /**
     * Copies the rows and deletes them as the module did before.
     * `ref` is what the module deletes by (journal: the date; finance: the id).
     * Returns null when there is nothing to delete for this user.
     */
    capture(db: DbClient, userId: string, ref: string): Promise<TrashCapture<S> | null>;
    /** Puts the rows back. Throws a localized CONFLICT when that is not possible. */
    restore(db: DbClient, actor: SettingsActor, snapshot: S): Promise<void>;
}

// ---------------------------------------------------------------------------
// API responses
// ---------------------------------------------------------------------------

export interface TrashSummaryByEntity {
    journalDay: JournalDaySummary;
    transaction: TransactionSummary;
    transfer: TransferSummary;
    account: AccountSummary;
    category: CategorySummary;
    debt: DebtSummary;
    savingsGoal: SavingsGoalSummary;
    activity: ActivitySummary;
    goal: GoalSummary;
    habit: HabitSummary;
    learning: LearningSummary;
    categoryBudget: CategoryBudgetSummary;
    debtPayment: DebtPaymentSummary;
    savingsContribution: SavingsContributionSummary;
    recurringExpense: RecurringExpenseSummary;
}

/** One trash item; checking `entity` tells the client which summary it carries. */
export type TrashItemDto = {
    [E in TrashEntity]: {
        id: string;
        entity: E;
        summary: TrashSummaryByEntity[E];
        deletedAt: string;
        expiresAt: string;
    };
}[TrashEntity];

export interface TrashListDto {
    items: TrashItemDto[];
    total: number;
    page: number;
    limit: number;
}

export interface TrashRestoreDto {
    id: string;
    entity: TrashEntity;
}
