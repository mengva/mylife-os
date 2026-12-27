import { prisma } from "@/server/config/config.db";
import {
    ACCOUNT_CHANNEL_CODES,
    accountTypeHasChannel,
    CURRENCY_CODES,
    DEFAULT_CURRENCY_CODE,
    getAccountsValidation,
    isOfferedCurrency,
    missingChannelField,
    OTHER_CHANNEL_CODE,
    type AccountType,
} from "@workspace/shared/schema/finance";
import type {
    ZodValidationCreateAccount,
    ZodValidationCreateTransfer,
    ZodValidationDeleteAccount,
    ZodValidationDeleteTransfer,
    ZodValidationListAccounts,
    ZodValidationListTransfers,
    ZodValidationUpdateAccount,
} from "@workspace/shared/schema/finance";
import {
    dateOnlyToTimestamp,
    emptyToNull,
    financeError,
    requireCurrencyAmounts,
    requireOfferedCurrency,
    requireOtherAmount,
    sumAmounts,
    toDateOnly,
    toDecimalAmount,
    toNumberAmount,
    totalsByCurrency,
    type FinanceActor,
} from "../finance.utils";
import { PreferencesServices } from "@/server/modules/settings/preferences/preferences.services";
import { TrashServices } from "@/server/modules/settings/trash/trash.services";
import { FinanceAccountsRepository as Repo, type AccountRow, type TransferRow } from "./accounts.repository";
import type {
    AccountTotalDto,
    CurrencyChoiceDto,
    FinanceAccountDto,
    FinanceAccountsSummaryDto,
    TransferDto,
    TransferListDto,
} from "./accounts.type";

interface ChannelFields {
    channelCode: string | null;
    channelName: string | null;
    accountNumber: string | null;
}

/** Keeps only the channel fields that fit the account: none for cash, and a written name only for OTHER. */
const toChannelData = (type: AccountType, fields: ChannelFields): ChannelFields =>
    accountTypeHasChannel(type)
        ? { ...fields, channelName: fields.channelCode === OTHER_CHANNEL_CODE ? fields.channelName : null }
        : { channelCode: null, channelName: null, accountNumber: null };

/**
 * Channel fields to save for an update, or null when the update does not touch them. Accounts saved
 * before channels existed can still be archived or made the default without choosing one.
 */
const mergeChannel = (actor: FinanceActor, current: AccountRow, input: ZodValidationUpdateAccount): ChannelFields | null => {
    const touched = [input.type, input.channelCode, input.channelName, input.accountNumber].some((v) => v !== undefined);
    if (!touched) return null;

    const pick = (sent: string | undefined, saved: string | null) => (sent === undefined ? saved : emptyToNull(sent) ?? null);
    const type = input.type ?? current.type;
    const data = toChannelData(type, {
        channelCode: pick(input.channelCode, current.channelCode),
        channelName: pick(input.channelName, current.channelName),
        accountNumber: pick(input.accountNumber, current.accountNumber),
    });
    const missing = missingChannelField({ type, ...data });
    if (missing) {
        return financeError(actor, missing === "channelCode" ? "accountChannelRequired" : "accountChannelNameRequired", "BAD_REQUEST");
    }
    return data;
};

const toAccountDto = (row: AccountRow, balance: number): FinanceAccountDto => ({
    id: row.id,
    name: row.name,
    type: row.type,
    currencyCode: row.currencyCode,
    channelCode: ACCOUNT_CHANNEL_CODES.find((code) => code === row.channelCode) ?? null,
    channelName: row.channelName,
    accountNumber: row.accountNumber,
    openingBalance: toNumberAmount(row.openingBalance),
    balance,
    note: row.note,
    isDefault: row.isDefault,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
});

const toTransferDto = (row: TransferRow): TransferDto => ({
    id: row.id,
    fromAccountId: row.fromAccountId,
    fromAccountName: row.fromAccount.name,
    fromCurrencyCode: row.fromAccount.currencyCode,
    toAccountId: row.toAccountId,
    toAccountName: row.toAccount.name,
    toCurrencyCode: row.toAccount.currencyCode,
    amount: toNumberAmount(row.amount),
    toAmount: row.toAmount === null ? null : toNumberAmount(row.toAmount),
    note: row.note,
    transferredAt: toDateOnly(row.transferredAt) ?? "",
});

/** What the accounts hold together, per currency. */
export const toAccountTotals = (accounts: { currencyCode: string; balance: number }[]): AccountTotalDto[] =>
    totalsByCurrency(accounts, (rows) => ({ balance: sumAmounts(rows.map((row) => row.balance)) }));

export class FinanceAccountsServices {
    /**
     * The currency for totals and charts: the chosen one, or the one in the user's preferences. Accounts
     * saved before the list of offered currencies existed can still be looked at in their own currency.
     */
    static async chooseCurrency(userId: string, chosen: string | undefined): Promise<CurrencyChoiceDto> {
        const [currencyCode, used] = await Promise.all([
            chosen ?? PreferencesServices.defaultCurrency(userId),
            Repo.findCurrencies(userId),
        ]);
        return { currencyCode, currencies: [...CURRENCY_CODES, ...used.filter((code) => !isOfferedCurrency(code))] };
    }

    /**
     * Movement per account (income - expense + transfers in - transfers out),
     * without the opening balance. Used by accounts and the finance overview.
     */
    static async computeMovements(userId: string): Promise<Map<string, number>> {
        const [txSums, outSums, inSums] = await Promise.all([
            Repo.sumTransactionsByAccount(userId),
            Repo.sumTransfersOut(userId),
            Repo.sumTransfersIn(userId),
        ]);
        const movement = new Map<string, number>();
        const add = (id: string, value: number) => movement.set(id, sumAmounts([movement.get(id) ?? 0, value]));

        for (const row of txSums) {
            const amount = toNumberAmount(row._sum.amount);
            add(row.accountId, row.type === "INCOME" ? amount : -amount);
        }
        for (const row of outSums) add(row.fromAccountId, -toNumberAmount(row._sum.amount));
        for (const row of inSums) add(row.toAccountId, toNumberAmount(row._sum.amount));
        return movement;
    }

    static async list(actor: FinanceActor, input: ZodValidationListAccounts): Promise<FinanceAccountsSummaryDto> {
        const [rows, movement] = await Promise.all([
            Repo.findMany(actor.userId, input.includeInactive ?? false),
            this.computeMovements(actor.userId),
        ]);
        const accounts = rows.map((row) =>
            toAccountDto(row, sumAmounts([toNumberAmount(row.openingBalance), movement.get(row.id) ?? 0]))
        );
        return { accounts, totals: toAccountTotals(accounts.filter((a) => a.isActive)) };
    }

    /** Loads an account of the caller or throws NOT_FOUND. */
    static async requireAccount(actor: FinanceActor, accountId: string, options: { active?: boolean } = {}) {
        const account = await Repo.findById(actor.userId, accountId);
        if (!account) return financeError(actor, "accountNotFound", "NOT_FOUND");
        if (options.active && !account.isActive) return financeError(actor, "accountInactive", "BAD_REQUEST");
        return account;
    }

    static async create(actor: FinanceActor, input: ZodValidationCreateAccount): Promise<FinanceAccountDto> {
        const currencyCode = input.currencyCode || DEFAULT_CURRENCY_CODE;
        requireCurrencyAmounts(actor, currencyCode, [input.openingBalance]);
        const row = await prisma.$transaction(async (tx) => {
            // The first account always becomes the default one.
            const isDefault = input.isDefault === true || (await Repo.countActive(actor.userId, tx)) === 0;
            if (isDefault) await Repo.clearDefault(actor.userId, null, tx);
            return Repo.create(
                {
                    userId: actor.userId,
                    name: input.name,
                    type: input.type,
                    currencyCode,
                    ...toChannelData(input.type, {
                        channelCode: emptyToNull(input.channelCode) ?? null,
                        channelName: emptyToNull(input.channelName) ?? null,
                        accountNumber: emptyToNull(input.accountNumber) ?? null,
                    }),
                    openingBalance: toDecimalAmount(input.openingBalance),
                    note: emptyToNull(input.note) ?? null,
                    isDefault,
                },
                tx
            );
        });
        return toAccountDto(row, toNumberAmount(row.openingBalance));
    }

    static async update(actor: FinanceActor, input: ZodValidationUpdateAccount): Promise<FinanceAccountDto> {
        const current = await this.requireAccount(actor, input.accountId);
        const channel = mergeChannel(actor, current, input);
        // An account saved with a currency that is no longer offered keeps it; a new choice must be offered.
        const currencyCode = input.currencyCode ?? current.currencyCode;
        const currencyChanged = currencyCode !== current.currencyCode;
        if (currencyChanged) requireOfferedCurrency(actor, currencyCode);
        requireCurrencyAmounts(actor, currencyCode, [input.openingBalance ?? toNumberAmount(current.openingBalance)]);

        const row = await prisma.$transaction(async (tx) => {
            // Amounts are in the currency of the account: changing it would change what they are worth.
            if (currencyChanged && (await Repo.countReferences(current.id, tx)) > 0) {
                return financeError(actor, "accountCurrencyLocked", "CONFLICT");
            }
            const willBeActive = input.isActive ?? current.isActive;
            // An archived account cannot stay the default one.
            let isDefault = input.isDefault ?? current.isDefault;
            if (!willBeActive) isDefault = false;

            if (isDefault && !current.isDefault) await Repo.clearDefault(actor.userId, current.id, tx);

            const updated = await Repo.update(
                current.id,
                {
                    name: input.name,
                    type: input.type,
                    currencyCode: input.currencyCode,
                    ...channel,
                    openingBalance: input.openingBalance === undefined ? undefined : toDecimalAmount(input.openingBalance),
                    note: emptyToNull(input.note),
                    isActive: input.isActive,
                    isDefault,
                },
                tx
            );

            // Losing the default flag: hand it to the oldest remaining active account.
            if (current.isDefault && !isDefault) {
                const next = await Repo.findOldestActive(actor.userId, current.id, tx);
                if (next) await Repo.update(next.id, { isDefault: true }, tx);
            }
            return updated;
        });

        const movement = await this.computeMovements(actor.userId);
        return toAccountDto(row, sumAmounts([toNumberAmount(row.openingBalance), movement.get(row.id) ?? 0]));
    }

    /** Moves the account to the trash (restorable for TRASH_RETENTION_DAYS); `trashItemId` lets the client offer "Undo". */
    static async remove(actor: FinanceActor, input: ZodValidationDeleteAccount): Promise<{ id: string; trashItemId: string }> {
        const current = await this.requireAccount(actor, input.accountId);
        if ((await Repo.countReferences(current.id)) > 0) {
            return financeError(actor, "accountInUse", "CONFLICT");
        }
        return prisma.$transaction(async (tx) => {
            const trashItemId = await TrashServices.moveToTrash(tx, actor.userId, "account", current.id);
            if (!trashItemId) return financeError(actor, "accountNotFound", "NOT_FOUND");
            if (current.isDefault) {
                const next = await Repo.findOldestActive(actor.userId, current.id, tx);
                if (next) await Repo.update(next.id, { isDefault: true }, tx);
            }
            return { id: current.id, trashItemId };
        });
    }

    // ----- transfers -----

    static async listTransfers(actor: FinanceActor, input: ZodValidationListTransfers): Promise<TransferListDto> {
        if (input.accountId) await this.requireAccount(actor, input.accountId);
        const [rows, total] = await Repo.findTransfers(
            actor.userId,
            input.accountId,
            (input.page - 1) * input.limit,
            input.limit
        );
        return { items: rows.map(toTransferDto), total, page: input.page, limit: input.limit };
    }

    static async createTransfer(actor: FinanceActor, input: ZodValidationCreateTransfer): Promise<TransferDto> {
        // Both accounts must belong to the caller and be active (ids from the client are never trusted).
        const from = await this.requireAccount(actor, input.fromAccountId, { active: true });
        const to = await this.requireAccount(actor, input.toAccountId, { active: true });
        const toAmount = requireOtherAmount(
            actor,
            { currencyCode: from.currencyCode, amount: input.amount },
            { currencyCode: to.currencyCode, amount: input.toAmount },
            getAccountsValidation(actor.locale).receivedAmountRequiredMessage
        );

        const row = await Repo.createTransfer({
            userId: actor.userId,
            fromAccountId: input.fromAccountId,
            toAccountId: input.toAccountId,
            amount: toDecimalAmount(input.amount),
            toAmount: toAmount === null ? null : toDecimalAmount(toAmount),
            note: emptyToNull(input.note) ?? null,
            transferredAt: dateOnlyToTimestamp(input.transferredAt),
        });
        return toTransferDto(row);
    }

    /** Moves the transfer to the trash (restorable for TRASH_RETENTION_DAYS); `trashItemId` is for "Undo". */
    static async removeTransfer(
        actor: FinanceActor,
        input: ZodValidationDeleteTransfer
    ): Promise<{ id: string; trashItemId: string }> {
        const transfer = await Repo.findTransferById(actor.userId, input.transferId);
        if (!transfer) return financeError(actor, "transferNotFound", "NOT_FOUND");
        const trashItemId = await TrashServices.trash(actor.userId, "transfer", transfer.id);
        if (!trashItemId) return financeError(actor, "transferNotFound", "NOT_FOUND");
        return { id: transfer.id, trashItemId };
    }
}
