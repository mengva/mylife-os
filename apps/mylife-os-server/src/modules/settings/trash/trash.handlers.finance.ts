import { DEFAULT_CURRENCY_CODE } from "@workspace/shared/schema/finance";
import { TRANSACTION_MAX_ATTACHMENTS } from "@workspace/shared/schema/finance";
import { FinanceAttachmentsRepository as Attachments } from "@/server/modules/finance/attachments/attachments.repository";
import { MediaRepository } from "@/server/modules/media/media.repository";
import { statusAfterPayments, ZERO_AMOUNT, type DecimalAmount } from "@/server/modules/finance/finance.utils";
import { settingsError } from "../settings.utils";
import {
    accountCurrenciesOf,
    accountsExist,
    accountsKeepCurrency,
    attachmentFiles,
    inChunks,
    insertTransactions,
    releaseAttachmentFiles,
    toDateOnly,
    toTransactionSnapshot,
    TRANSACTION_INCLUDE,
    type TransactionWithLinks,
} from "./trash.handlers.shared";
import type {
    AccountSnapshot,
    CategoryBudgetSnapshot,
    CategorySnapshot,
    ContactSnapshot,
    ReceiptSnapshot,
    DbClient,
    DebtPaymentSnapshot,
    DebtSnapshot,
    RecurringExpenseSnapshot,
    SavingsContributionSnapshot,
    SavingsGoalSnapshot,
    TrashHandler,
} from "./trash.type";

// Finance data: accounts, categories, debts, savings goals, contacts, receipts.
// Queries run one after another: they share one database transaction.

const ids = (rows: { id: string }[]) => rows.map((row) => row.id);
const sum = (rows: { amount: DecimalAmount }[]) => rows.reduce((total, row) => total.plus(row.amount), ZERO_AMOUNT);

/** Links back the rows that lost their link: `update` gets the ids in chunks. */
const relink = async (rowIds: string[], update: (chunk: string[]) => Promise<unknown>) => {
    for (const chunk of inChunks(rowIds)) await update(chunk);
};

/**
 * A finance account (`ref` = its id). Only an account without transactions, transfers or
 * debt payments can be deleted (checked before). Moving the default flag stays in the accounts module.
 */
export const accountHandler: TrashHandler<AccountSnapshot> = {
    entity: "account",

    async capture(db, userId, ref) {
        const account = await db.financeAccount.findFirst({ where: { id: ref, userId } });
        if (!account) return null;
        const where = { accountId: account.id };
        const recurringExpenses = await db.recurringExpense.findMany({ where, select: { id: true } });
        const savingsGoals = await db.savingsGoal.findMany({ where, select: { id: true } });
        const savingsContributions = await db.savingsContribution.findMany({ where, select: { id: true } });

        // Same as before: those links are cleared by SetNull.
        await db.financeAccount.delete({ where: { id: account.id } });

        return {
            entityId: account.id,
            summary: {
                name: account.name,
                type: account.type,
                currencyCode: account.currencyCode,
                openingBalance: Number(account.openingBalance),
            },
            snapshot: {
                account,
                recurringExpenseIds: ids(recurringExpenses),
                savingsGoalIds: ids(savingsGoals),
                savingsContributionIds: ids(savingsContributions),
            },
        };
    },

    async restore(db, actor, { account, recurringExpenseIds, savingsGoalIds, savingsContributionIds }) {
        const userId = actor.userId;
        // Another account became the default when this one was deleted: that one stays the default.
        const otherDefault = account.isDefault
            ? await db.financeAccount.findFirst({ where: { userId, isDefault: true }, select: { id: true } })
            : null;
        await db.financeAccount.create({ data: { ...account, userId, isDefault: account.isDefault && !otherDefault } });

        const data = { accountId: account.id };
        await relink(recurringExpenseIds, (chunk) =>
            db.recurringExpense.updateMany({ where: { id: { in: chunk }, userId, accountId: null }, data })
        );
        await relink(savingsGoalIds, (chunk) =>
            db.savingsGoal.updateMany({ where: { id: { in: chunk }, userId, accountId: null }, data })
        );
        await relink(savingsContributionIds, (chunk) =>
            db.savingsContribution.updateMany({
                where: { id: { in: chunk }, accountId: null, savingsGoal: { userId } },
                data,
            })
        );
    },
};

/** A finance category (`ref` = its id): transactions keep their data, budget lines go with it. */
export const categoryHandler: TrashHandler<CategorySnapshot> = {
    entity: "category",

    async capture(db, userId, ref) {
        const category = await db.category.findFirst({ where: { id: ref, userId } });
        if (!category) return null;
        const where = { categoryId: category.id, userId };
        const transactions = await db.transaction.findMany({ where, select: { id: true } });
        const recurringExpenses = await db.recurringExpense.findMany({ where, select: { id: true } });
        const budgets = await db.categoryBudget.findMany({ where: { categoryId: category.id } });

        // Same as before: transactions and recurring expenses lose the category (SetNull),
        // its budget lines are removed (cascade).
        await db.category.delete({ where: { id: category.id } });

        return {
            entityId: category.id,
            summary: {
                name: category.name,
                type: category.type,
                icon: category.icon,
                color: category.color,
                transactionCount: transactions.length,
            },
            snapshot: {
                category,
                transactionIds: ids(transactions),
                recurringExpenseIds: ids(recurringExpenses),
                budgets,
            },
        };
    },

    async restore(db, actor, { category, transactionIds, recurringExpenseIds, budgets }) {
        const userId = actor.userId;
        // Same rule as creating a category: one name per type, whatever the letter case.
        const taken = await db.category.findFirst({
            where: { userId, type: category.type, name: { equals: category.name, mode: "insensitive" } },
            select: { id: true },
        });
        if (taken) settingsError(actor, "trashRestoreCategoryExists", "CONFLICT");

        await db.category.create({ data: { ...category, userId } });

        const data = { categoryId: category.id };
        await relink(transactionIds, (chunk) =>
            db.transaction.updateMany({ where: { id: { in: chunk }, userId, categoryId: null }, data })
        );
        await relink(recurringExpenseIds, (chunk) =>
            db.recurringExpense.updateMany({ where: { id: { in: chunk }, userId, categoryId: null }, data })
        );

        // Budget lines come back only into monthly budgets that still exist.
        if (budgets.length > 0) {
            const months = await db.monthlyBudget.findMany({
                where: { id: { in: [...new Set(budgets.map((budget) => budget.monthlyBudgetId))] }, userId },
                select: { id: true },
            });
            const kept = new Set(ids(months));
            const rows = budgets.filter((budget) => kept.has(budget.monthlyBudgetId));
            if (rows.length > 0) await db.categoryBudget.createMany({ data: rows, skipDuplicates: true });
        }
    },
};

/** A debt (`ref` = its id), with its payments and the transaction of each payment. */
export const debtHandler: TrashHandler<DebtSnapshot> = {
    entity: "debt",

    async capture(db, userId, ref) {
        const found = await db.debt.findFirst({ where: { id: ref, userId }, include: { payments: true } });
        if (!found) return null;
        const { payments, ...debt } = found;
        const transactionIds = payments.map((payment) => payment.transactionId);
        const transactions =
            transactionIds.length > 0
                ? await db.transaction.findMany({ where: { id: { in: transactionIds }, userId }, include: TRANSACTION_INCLUDE })
                : [];

        // Same as before: the payments go by cascade, then their transactions.
        await db.debt.delete({ where: { id: debt.id } });
        if (transactionIds.length > 0) await db.transaction.deleteMany({ where: { id: { in: transactionIds } } });
        const snapshots = transactions.map(toTransactionSnapshot);
        await releaseAttachmentFiles(db, snapshots);

        return {
            entityId: debt.id,
            summary: {
                direction: debt.direction,
                personName: debt.personName,
                title: debt.title,
                currencyCode: debt.currencyCode,
                principalAmount: Number(debt.principalAmount),
                paidAmount: Number(sum(payments)),
                paymentCount: payments.length,
            },
            snapshot: { debt, payments, transactions: snapshots },
        };
    },

    async restore(db, actor, { debt, payments, transactions }) {
        const userId = actor.userId;
        const accountIds = [
            ...payments.map((payment) => payment.accountId),
            ...transactions.map((item) => item.transaction.accountId),
        ];
        if (!(await accountsExist(db, userId, accountIds))) {
            settingsError(actor, "trashRestoreDebtAccountMissing", "CONFLICT");
        }
        if (!(await accountsKeepCurrency(db, userId, accountCurrenciesOf(transactions)))) {
            settingsError(actor, "trashRestoreCurrencyChanged", "CONFLICT");
        }
        // A contact deleted since: the debt keeps the person's name, without the link.
        const contact = debt.contactId
            ? await db.contact.findFirst({ where: { id: debt.contactId, userId }, select: { id: true } })
            : null;

        await db.debt.create({ data: { ...debt, userId, contactId: contact?.id ?? null } });
        await insertTransactions(db, userId, transactions);
        if (payments.length > 0) await db.debtPayment.createMany({ data: payments });
    },

    files: ({ transactions }) => attachmentFiles(transactions),
};

/** A contact (`ref` = its id) with its photo. Its debts stay, with the person's name. */
export const contactHandler: TrashHandler<ContactSnapshot> = {
    entity: "contact",

    async capture(db, userId, ref) {
        const contact = await db.contact.findFirst({ where: { id: ref, userId } });
        if (!contact) return null;
        const debtIds = ids(await db.debt.findMany({ where: { contactId: contact.id, userId }, select: { id: true } }));

        // Same as before: the link of its debts is cleared by SetNull, and the photo is released.
        await db.contact.delete({ where: { id: contact.id } });
        if (contact.avatarAssetId) await MediaRepository.markDeleted([contact.avatarAssetId], db);

        return {
            entityId: contact.id,
            summary: { name: contact.name, nickname: contact.nickname, phone: contact.phone, debtCount: debtIds.length },
            snapshot: { contact, debtIds },
        };
    },

    async restore(db, actor, { contact, debtIds }) {
        const userId = actor.userId;
        // Same rule as creating a contact: one name, whatever the letter case.
        const taken = await db.contact.findFirst({
            where: { userId, name: { equals: contact.name, mode: "insensitive" } },
            select: { id: true },
        });
        if (taken) settingsError(actor, "trashRestoreContactExists", "CONFLICT");

        // A photo already removed from storage is left out.
        const [avatarAssetId = null] = contact.avatarAssetId ? await MediaRepository.reclaim(userId, [contact.avatarAssetId], db) : [];
        await db.contact.create({ data: { ...contact, userId, avatarAssetId } });
        // Only debts not linked to someone else since.
        await relink(debtIds, (chunk) =>
            db.debt.updateMany({ where: { id: { in: chunk }, userId, contactId: null }, data: { contactId: contact.id } })
        );
    },

    files: ({ contact }) => (contact.avatarAssetId ? [contact.avatarAssetId] : []),
};

/** A receipt (`ref` = its transaction_attachments id). Its transaction stays. */
export const receiptHandler: TrashHandler<ReceiptSnapshot> = {
    entity: "receipt",

    async capture(db, userId, ref) {
        const found = await db.transactionAttachment.findFirst({
            where: { id: ref, userId },
            include: {
                asset: { select: { fileName: true } },
                transaction: { select: { type: true, amount: true, note: true, transactionAt: true, account: { select: { currencyCode: true } } } },
            },
        });
        if (!found) return null;
        const { asset, transaction, ...attachment } = found;

        await db.transactionAttachment.delete({ where: { id: attachment.id } });
        await MediaRepository.markDeleted([attachment.assetId], db);

        return {
            entityId: attachment.id,
            summary: {
                fileName: asset.fileName,
                type: transaction.type,
                amount: Number(transaction.amount),
                currencyCode: transaction.account.currencyCode,
                note: transaction.note,
                date: toDateOnly(transaction.transactionAt),
            },
            snapshot: { attachment },
        };
    },

    async restore(db, actor, { attachment }) {
        const { transactionId, assetId } = attachment;
        const userId = actor.userId;
        // Same lock as adding a receipt, so the limit holds.
        if (!(await Attachments.lockTransaction(userId, transactionId, db))) {
            settingsError(actor, "trashRestoreReceiptTransactionMissing", "CONFLICT");
        }
        if ((await Attachments.count(transactionId, db)) >= TRANSACTION_MAX_ATTACHMENTS) {
            settingsError(actor, "trashRestoreReceiptLimit", "CONFLICT");
        }
        const [file] = await MediaRepository.reclaim(userId, [assetId], db);
        if (!file) settingsError(actor, "trashRestoreReceiptFileMissing", "CONFLICT");
        await db.transactionAttachment.create({ data: { ...attachment, userId } });
    },

    files: ({ attachment }) => [attachment.assetId],
};

/** A savings goal (`ref` = its id), with its contributions and the transactions they created. */
export const savingsGoalHandler: TrashHandler<SavingsGoalSnapshot> = {
    entity: "savingsGoal",

    async capture(db, userId, ref) {
        const found = await db.savingsGoal.findFirst({ where: { id: ref, userId }, include: { contributions: true } });
        if (!found) return null;
        const { contributions, ...goal } = found;
        const transactionIds = contributions.flatMap((contribution) => contribution.transactionId ?? []);
        const transactions =
            transactionIds.length > 0
                ? await db.transaction.findMany({ where: { id: { in: transactionIds }, userId }, include: TRANSACTION_INCLUDE })
                : [];

        // The contributions go by cascade, then their transactions: the money is back on the accounts.
        await db.savingsGoal.delete({ where: { id: goal.id } });
        if (transactions.length > 0) await db.transaction.deleteMany({ where: { id: { in: ids(transactions) }, userId } });
        const snapshots = transactions.map(toContributionTransaction);
        await releaseAttachmentFiles(db, snapshots);

        return {
            entityId: goal.id,
            summary: {
                title: goal.title,
                currencyCode: goal.currencyCode,
                targetAmount: Number(goal.targetAmount),
                savedAmount: Number(sum(contributions)),
                targetDate: goal.targetDate ? toDateOnly(goal.targetDate) : null,
            },
            snapshot: { goal, contributions, transactions: snapshots },
        };
    },

    async restore(db, actor, { goal, contributions, transactions = [] }) {
        const userId = actor.userId;
        if (!(await accountsExist(db, userId, transactions.map((item) => item.transaction.accountId)))) {
            settingsError(actor, "trashRestoreSavingsAccountMissing", "CONFLICT");
        }
        if (!(await accountsKeepCurrency(db, userId, accountCurrenciesOf(transactions)))) {
            settingsError(actor, "trashRestoreCurrencyChanged", "CONFLICT");
        }
        await insertTransactions(db, userId, transactions);

        const accounts = await existingAccountIds(db, userId, [
            goal.accountId,
            ...contributions.map((contribution) => contribution.accountId),
        ]);
        // A transaction keeps its link only if it still exists and no other contribution took it.
        const transactionIds = contributions.flatMap((contribution) => contribution.transactionId ?? []);
        const freeTransactions = new Set(
            transactionIds.length > 0
                ? ids(
                      await db.transaction.findMany({
                          where: { id: { in: transactionIds }, userId, savingsContribution: { is: null } },
                          select: { id: true },
                      })
                  )
                : []
        );
        const keepAccount = (id: string | null) => (id && accounts.has(id) ? id : null);

        await db.savingsGoal.create({ data: { ...goal, userId, accountId: keepAccount(goal.accountId) } });
        if (contributions.length > 0) {
            await db.savingsContribution.createMany({
                data: contributions.map((contribution) => ({
                    ...contribution,
                    accountId: keepAccount(contribution.accountId),
                    transactionId:
                        contribution.transactionId && freeTransactions.has(contribution.transactionId)
                            ? contribution.transactionId
                            : null,
                })),
            });
        }
    },

    files: ({ transactions = [] }) => attachmentFiles(transactions),
};

/** A recurring item (`ref` = its id), with its history. The transactions it recorded are not touched. */
export const recurringExpenseHandler: TrashHandler<RecurringExpenseSnapshot> = {
    entity: "recurringExpense",

    async capture(db, userId, ref) {
        const found = await db.recurringExpense.findFirst({ where: { id: ref, userId }, include: { logs: true } });
        if (!found) return null;
        const { logs, ...recurringExpense } = found;

        // The history goes by cascade.
        await db.recurringExpense.delete({ where: { id: recurringExpense.id } });

        return {
            entityId: recurringExpense.id,
            summary: {
                title: recurringExpense.title,
                type: recurringExpense.type,
                amount: Number(recurringExpense.amount),
                currencyCode: recurringExpense.currencyCode,
                interval: recurringExpense.interval,
                startDate: toDateOnly(recurringExpense.startDate),
                endDate: recurringExpense.endDate ? toDateOnly(recurringExpense.endDate) : null,
            },
            snapshot: { recurringExpense, logs },
        };
    },

    // An account, category or transaction deleted since is left empty, as deleting it would have done.
    async restore(db, actor, { recurringExpense, logs }) {
        const userId = actor.userId;
        const accounts = await existingAccountIds(db, userId, [recurringExpense.accountId]);
        const category = recurringExpense.categoryId
            ? await db.category.findFirst({ where: { id: recurringExpense.categoryId, userId }, select: { id: true } })
            : null;
        const transactions = new Set<string>();
        for (const chunk of inChunks(logs.flatMap((log) => log.transactionId ?? []))) {
            const rows = await db.transaction.findMany({
                where: { id: { in: chunk }, userId, recurringLog: { is: null } },
                select: { id: true },
            });
            for (const row of rows) transactions.add(row.id);
        }

        await db.recurringExpense.create({
            data: {
                ...recurringExpense,
                userId,
                accountId: recurringExpense.accountId && accounts.has(recurringExpense.accountId) ? recurringExpense.accountId : null,
                categoryId: category?.id ?? null,
            },
        });
        for (const chunk of inChunks(logs)) {
            await db.recurringExpenseLog.createMany({
                data: chunk.map((log) => ({
                    ...log,
                    transactionId: log.transactionId && transactions.has(log.transactionId) ? log.transactionId : null,
                })),
            });
        }
    },
};

/** The link back is on the contribution, which is restored after its transaction. */
const toContributionTransaction = (row: TransactionWithLinks) => ({ ...toTransactionSnapshot(row), savingsContributionId: null });

/** The ids, among these, that are still accounts of the user. */
const existingAccountIds = async (db: DbClient, userId: string, accountIds: (string | null)[]) => {
    const wanted = [...new Set(accountIds.filter((id): id is string => id !== null))];
    if (wanted.length === 0) return new Set<string>();
    return new Set(ids(await db.financeAccount.findMany({ where: { id: { in: wanted }, userId }, select: { id: true } })));
};

// ----- single rows inside a month budget, a debt or a savings goal -----
// Each comes back only into its parent, and only if that is still allowed by the same rule
// as adding the row by hand.

/** One budget line of a month (`ref` = its id). */
export const categoryBudgetHandler: TrashHandler<CategoryBudgetSnapshot> = {
    entity: "categoryBudget",

    async capture(db, userId, ref) {
        const found = await db.categoryBudget.findFirst({
            where: { id: ref, monthlyBudget: { userId } },
            include: { monthlyBudget: { select: { month: true, year: true, currencyCode: true } }, category: { select: { name: true } } },
        });
        if (!found) return null;
        const { monthlyBudget, category, ...budget } = found;

        await db.categoryBudget.delete({ where: { id: budget.id } });

        return {
            entityId: budget.id,
            summary: {
                categoryName: category.name,
                month: monthlyBudget.month,
                year: monthlyBudget.year,
                currencyCode: monthlyBudget.currencyCode,
                plannedAmount: Number(budget.plannedAmount),
            },
            snapshot: { budget },
        };
    },

    async restore(db, actor, { budget }) {
        const userId = actor.userId;
        const month = await db.monthlyBudget.findFirst({ where: { id: budget.monthlyBudgetId, userId }, select: { id: true } });
        if (!month) settingsError(actor, "trashRestoreBudgetMonthMissing", "CONFLICT");
        const category = await db.category.findFirst({ where: { id: budget.categoryId, userId }, select: { id: true } });
        if (!category) settingsError(actor, "trashRestoreBudgetCategoryMissing", "CONFLICT");
        // One line per category and month: never overwrite the amount the user set since.
        const taken = await db.categoryBudget.findFirst({
            where: { monthlyBudgetId: budget.monthlyBudgetId, categoryId: budget.categoryId },
            select: { id: true },
        });
        if (taken) settingsError(actor, "trashRestoreBudgetLineExists", "CONFLICT");

        await db.categoryBudget.create({ data: budget });
    },
};

/**
 * One payment of a debt (`ref` = its id), with the transaction it created.
 * The debt status is updated by the debts module on delete, and here on restore.
 */
export const debtPaymentHandler: TrashHandler<DebtPaymentSnapshot> = {
    entity: "debtPayment",

    async capture(db, userId, ref) {
        const found = await db.debtPayment.findFirst({
            where: { id: ref, debt: { userId } },
            include: {
                debt: { select: { personName: true, direction: true, currencyCode: true } },
                account: { select: { name: true } },
            },
        });
        if (!found) return null;
        const { debt, account, ...payment } = found;
        const transaction = await db.transaction.findFirst({
            where: { id: payment.transactionId, userId },
            include: TRANSACTION_INCLUDE,
        });
        if (!transaction) return null;

        // Same as before: the payment first (it holds the link), then its transaction.
        await db.debtPayment.delete({ where: { id: payment.id } });
        await db.transaction.delete({ where: { id: transaction.id } });
        const snapshot = toTransactionSnapshot(transaction);
        await releaseAttachmentFiles(db, [snapshot]);

        return {
            entityId: payment.id,
            summary: {
                direction: debt.direction,
                personName: debt.personName,
                amount: Number(payment.amount),
                paidAt: toDateOnly(payment.paidAt),
                accountName: account.name,
                currencyCode: debt.currencyCode,
            },
            snapshot: { payment, debtCurrencyCode: debt.currencyCode, transaction: snapshot },
        };
    },

    async restore(db, actor, { payment, debtCurrencyCode = DEFAULT_CURRENCY_CODE, transaction }) {
        const userId = actor.userId;
        const debt = await db.debt.findFirst({
            where: { id: payment.debtId, userId },
            select: { id: true, status: true, currencyCode: true, principalAmount: true },
        });
        if (!debt) return settingsError(actor, "trashRestorePaymentDebtMissing", "CONFLICT");
        // A debt without payments can change its currency: this amount would then mean something else.
        if (debt.currencyCode !== debtCurrencyCode) settingsError(actor, "trashRestoreParentCurrencyChanged", "CONFLICT");
        // Same rules as adding a payment: an active debt, never paid beyond its amount.
        if (debt.status !== "ACTIVE") settingsError(actor, "trashRestorePaymentDebtNotActive", "CONFLICT");
        const paid = (await paidOn(db, debt.id)).plus(payment.amount);
        if (paid.gt(debt.principalAmount)) {
            settingsError(actor, "trashRestorePaymentExceedsDebt", "CONFLICT");
        }
        if (!(await accountsExist(db, userId, [payment.accountId, transaction.transaction.accountId]))) {
            settingsError(actor, "trashRestoreAccountMissing", "CONFLICT");
        }

        if (!(await accountsKeepCurrency(db, userId, accountCurrenciesOf([transaction])))) {
            settingsError(actor, "trashRestoreCurrencyChanged", "CONFLICT");
        }

        await insertTransactions(db, userId, [transaction]);
        await db.debtPayment.create({ data: payment });

        const status = statusAfterPayments(debt.status, debt.principalAmount, paid);
        if (status !== debt.status) await db.debt.update({ where: { id: debt.id }, data: { status } });
    },

    files: ({ transaction }) => attachmentFiles([transaction]),
};

/**
 * One contribution to a savings goal (`ref` = its id); a negative amount is a withdrawal.
 * The goal's "completed" flag is updated by the savings module on delete, and here on restore.
 */
export const savingsContributionHandler: TrashHandler<SavingsContributionSnapshot> = {
    entity: "savingsContribution",

    async capture(db, userId, ref) {
        const found = await db.savingsContribution.findFirst({
            where: { id: ref, savingsGoal: { userId } },
            include: { savingsGoal: { select: { title: true, currencyCode: true } } },
        });
        if (!found) return null;
        const { savingsGoal, ...contribution } = found;

        const transaction = contribution.transactionId
            ? await db.transaction.findFirst({ where: { id: contribution.transactionId, userId }, include: TRANSACTION_INCLUDE })
            : null;

        // The contribution first (it holds the link), then its transaction: the money is back on the account.
        await db.savingsContribution.delete({ where: { id: contribution.id } });
        const snapshot = transaction ? toContributionTransaction(transaction) : undefined;
        if (snapshot) {
            await db.transaction.delete({ where: { id: snapshot.transaction.id } });
            await releaseAttachmentFiles(db, [snapshot]);
        }

        return {
            entityId: contribution.id,
            summary: {
                goalTitle: savingsGoal.title,
                currencyCode: savingsGoal.currencyCode,
                amount: Number(contribution.amount),
                contributedAt: toDateOnly(contribution.contributedAt),
                note: contribution.note,
            },
            snapshot: { contribution, goalCurrencyCode: savingsGoal.currencyCode, transaction: snapshot },
        };
    },

    async restore(db, actor, { contribution, goalCurrencyCode = DEFAULT_CURRENCY_CODE, transaction }) {
        const userId = actor.userId;
        const goal = await db.savingsGoal.findFirst({
            where: { id: contribution.savingsGoalId, userId },
            select: { id: true, currencyCode: true, targetAmount: true },
        });
        if (!goal) return settingsError(actor, "trashRestoreContributionGoalMissing", "CONFLICT");
        // A goal without contributions can change its currency: this amount would then mean something else.
        if (goal.currencyCode !== goalCurrencyCode) settingsError(actor, "trashRestoreParentCurrencyChanged", "CONFLICT");
        // Same rule as adding a withdrawal: never take out more than the goal holds.
        const saved = (await savedIn(db, goal.id)).plus(contribution.amount);
        if (saved.lt(0)) {
            settingsError(actor, "trashRestoreContributionExceedsSaved", "CONFLICT");
        }
        if (transaction) {
            if (!(await accountsExist(db, userId, [transaction.transaction.accountId]))) {
                settingsError(actor, "trashRestoreAccountMissing", "CONFLICT");
            }
            if (!(await accountsKeepCurrency(db, userId, accountCurrenciesOf([transaction])))) {
                settingsError(actor, "trashRestoreCurrencyChanged", "CONFLICT");
            }
            await insertTransactions(db, userId, [transaction]);
        }

        const accounts = await existingAccountIds(db, userId, [contribution.accountId]);
        const transactionFree = contribution.transactionId
            ? (await db.transaction.findFirst({
                  where: { id: contribution.transactionId, userId, savingsContribution: { is: null } },
                  select: { id: true },
              })) !== null
            : false;

        await db.savingsContribution.create({
            data: {
                ...contribution,
                accountId: contribution.accountId && accounts.has(contribution.accountId) ? contribution.accountId : null,
                transactionId: transactionFree ? contribution.transactionId : null,
            },
        });
        // Same rule as the savings module: completed once the target is reached.
        await db.savingsGoal.update({
            where: { id: goal.id },
            data: { isCompleted: saved.gte(goal.targetAmount) },
        });
    },

    files: ({ transaction }) => (transaction ? attachmentFiles([transaction]) : []),
};

const paidOn = async (db: DbClient, debtId: string) =>
    (await db.debtPayment.aggregate({ where: { debtId }, _sum: { amount: true } }))._sum.amount ?? ZERO_AMOUNT;

const savedIn = async (db: DbClient, savingsGoalId: string) =>
    (await db.savingsContribution.aggregate({ where: { savingsGoalId }, _sum: { amount: true } }))._sum.amount ??
    ZERO_AMOUNT;
