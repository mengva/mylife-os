import { TRPCError } from "@trpc/server";
import { Prisma } from "@/server/generated/client";
import type { MyContext } from "@/server/server/trpc/trpc.context";
import { AppError } from "@/server/utils/util.errors";
import { tRPCErrorHelper } from "@/server/utils/util.handleTRPCError";
import type { ErrorCode } from "@/server/utils/util.variable";
import { getFinanceMessage, type FinanceMessageKey } from "@/server/locales/finance/locale.finance";
import type { Locale } from "@workspace/shared/locale/common";
import {
    CATEGORY_COLOR_TOKENS,
    FINANCE_AMOUNT_DECIMALS,
    getFinanceFieldValidation,
    type CategoryColorToken,
    type DebtStatus,
} from "@workspace/shared/schema/finance";

// Helpers shared by every finance feature (services and controllers).

/** What every finance service needs from the request: who is calling and in which language. */
export interface FinanceActor {
    userId: string;
    locale: Locale;
}

export const toFinanceActor = (ctx: MyContext): FinanceActor => ({
    userId: ctx.userInfo.userId,
    locale: ctx.locale,
});

/** Throws a localized AppError (mapped to a TRPCError by `runFinance`). */
export const financeError = (actor: FinanceActor, key: FinanceMessageKey, code: ErrorCode): never => {
    throw new AppError(getFinanceMessage(actor.locale, key), code);
};

/**
 * Runs a finance controller call. AppError keeps its code and message; any other
 * error is logged and returned as a generic message, so database details never
 * reach the client.
 */
export const runFinance = async <T>(actor: FinanceActor, handler: () => Promise<T>): Promise<T> => {
    try {
        return await handler();
    } catch (error) {
        if (error instanceof TRPCError || error instanceof AppError) {
            return tRPCErrorHelper.tRPCError(error);
        }
        console.error("[finance]", error);
        throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: getFinanceMessage(actor.locale, "serverError"),
            cause: error,
        });
    }
};

/** Successful mutation response (same shape as HandlerSuccess.success). */
export const financeSuccess = <T>(actor: FinanceActor, key: FinanceMessageKey, data: T) => ({
    success: true as const,
    message: getFinanceMessage(actor.locale, key),
    data,
});

// ---------------------------------------------------------------------------
// Amounts: stored as Decimal(18, 2), sent over the API as numbers.
// Shared schemas cap amounts at FINANCE_MAX_AMOUNT, so toNumber() stays exact.
// Compare Decimals with .gt/.gte/.lt/.lte and add them with .plus: the operators
// (<, >=, +) compile, but work on their text ("9" >= "10" is true).
// ---------------------------------------------------------------------------

export type DecimalAmount = Prisma.Decimal;

export const ZERO_AMOUNT: DecimalAmount = new Prisma.Decimal(0);

export const toDecimalAmount = (value: number): DecimalAmount => new Prisma.Decimal(value);

export const toNumberAmount = (value: DecimalAmount | number | null | undefined): number =>
    value == null ? 0 : Number(value);

/** Adds amounts without the noise of floating-point numbers (0.1 + 0.2 = 0.3). */
export const sumAmounts = (values: number[]): number => {
    const factor = 10 ** FINANCE_AMOUNT_DECIMALS;
    // "+ 0" turns -0 into 0, which would be shown as "-0".
    return Math.round(values.reduce((sum, value) => sum + value, 0) * factor) / factor + 0;
};

/** Refuses an amount with decimals its currency does not have. Amounts not sent (null / undefined) are skipped. */
export const requireCurrencyAmounts = (
    actor: FinanceActor,
    currencyCode: string,
    amounts: (number | null | undefined)[]
): void => {
    const { currencyAmountIssue } = getFinanceFieldValidation(actor.locale);
    for (const amount of amounts) {
        const issue = amount == null ? null : currencyAmountIssue(amount, currencyCode);
        if (issue) throw new AppError(issue, "BAD_REQUEST");
    }
};

// ---------------------------------------------------------------------------
// Dates: the API uses "YYYY-MM-DD" strings.
// ---------------------------------------------------------------------------

/** "YYYY-MM-DD" -> Date at 00:00 UTC (for @db.Date columns). */
export const dateOnlyToDate = (value: string): Date => new Date(`${value}T00:00:00.000Z`);

/**
 * "YYYY-MM-DD" -> Date at 12:00 UTC (for DateTime columns). Noon keeps the same
 * calendar day in every timezone from UTC-11 to UTC+11, including Laos (UTC+7).
 */
export const dateOnlyToTimestamp = (value: string): Date => new Date(`${value}T12:00:00.000Z`);

/** Optional date input ("" / null / undefined mean "no date"). Returns undefined when the field was not sent. */
export const optionalDateOnly = (value: string | null | undefined): Date | null | undefined => {
    if (value === undefined) return undefined;
    if (value === null || value === "") return null;
    return dateOnlyToDate(value);
};

/** Date -> "YYYY-MM-DD" (UTC). */
export const toDateOnly = (value: Date | null | undefined): string | null =>
    value ? value.toISOString().slice(0, 10) : null;

/** Empty or whitespace-only text becomes null. Undefined stays undefined (field not sent). */
export const emptyToNull = (value: string | null | undefined): string | null | undefined => {
    if (value === undefined) return undefined;
    const trimmed = value?.trim() ?? "";
    return trimmed === "" ? null : trimmed;
};

/** [start, end) of a calendar month in UTC. */
export const monthRange = (year: number, month: number) => ({
    start: new Date(Date.UTC(year, month - 1, 1)),
    end: new Date(Date.UTC(year, month, 1)),
});

// ---------------------------------------------------------------------------
// Category colors are theme token names. Older rows may hold any string;
// only known tokens are sent to the client.
// ---------------------------------------------------------------------------

export const toCategoryColorToken = (value: string | null | undefined): CategoryColorToken | null =>
    value && (CATEGORY_COLOR_TOKENS as readonly string[]).includes(value) ? (value as CategoryColorToken) : null;

/** Debt status after its payments change. ACTIVE <-> PAID follows the remaining amount; CANCELLED is only set by the user. */
export const statusAfterPayments = (current: DebtStatus, principal: DecimalAmount, paid: DecimalAmount): DebtStatus => {
    if (current === "CANCELLED") return current;
    return paid.gte(principal) ? "PAID" : "ACTIVE";
};
