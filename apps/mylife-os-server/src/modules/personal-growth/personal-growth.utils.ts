import { TRPCError } from "@trpc/server";
import type { MyContext } from "@/server/server/trpc/trpc.context";
import { AppError } from "@/server/utils/util.errors";
import { tRPCErrorHelper } from "@/server/utils/util.handleTRPCError";
import type { ErrorCode } from "@/server/utils/util.variable";
import {
    getPersonalGrowthMessage,
    type PersonalGrowthMessageKey,
} from "@/server/locales/personal-growth/locale.personal-growth";
import type { Locale } from "@workspace/shared/locale/common";

// Helpers shared by goals, habits and learning (services and controllers).

export interface PersonalGrowthActor {
    userId: string;
    locale: Locale;
}

export const toPersonalGrowthActor = (ctx: MyContext): PersonalGrowthActor => ({
    userId: ctx.userInfo.userId,
    locale: ctx.locale,
});

/** Throws a localized AppError (mapped to a TRPCError by `runPersonalGrowth`). */
export const personalGrowthError = (
    actor: PersonalGrowthActor,
    key: PersonalGrowthMessageKey,
    code: ErrorCode
): never => {
    throw new AppError(getPersonalGrowthMessage(actor.locale, key), code);
};

/**
 * Runs a personal-growth controller call. AppError keeps its code and message;
 * any other error is logged and returned as a generic message.
 */
export const runPersonalGrowth = async <T>(actor: PersonalGrowthActor, handler: () => Promise<T>): Promise<T> => {
    try {
        return await handler();
    } catch (error) {
        if (error instanceof TRPCError || error instanceof AppError) {
            return tRPCErrorHelper.tRPCError(error);
        }
        console.error("[personal-growth]", error);
        throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: getPersonalGrowthMessage(actor.locale, "serverError"),
            cause: error,
        });
    }
};

/** Successful mutation response (same shape as HandlerSuccess.success). */
export const personalGrowthSuccess = <T>(actor: PersonalGrowthActor, key: PersonalGrowthMessageKey, data: T) => ({
    success: true as const,
    message: getPersonalGrowthMessage(actor.locale, key),
    data,
});

// ---------------------------------------------------------------------------
// Dates: the API uses "YYYY-MM-DD" strings. @db.Date columns hold 00:00 UTC.
// ---------------------------------------------------------------------------

const DAY_MS = 24 * 60 * 60 * 1000;

/** "YYYY-MM-DD" -> Date at 00:00 UTC (for @db.Date columns). */
export const dateOnlyToDate = (value: string): Date => new Date(`${value}T00:00:00.000Z`);

/**
 * "YYYY-MM-DD" -> Date at 12:00 UTC (for DateTime columns). Noon keeps the same
 * calendar day from UTC-11 to UTC+11, including Laos (UTC+7).
 */
export const dateOnlyToTimestamp = (value: string): Date => new Date(`${value}T12:00:00.000Z`);

/** Optional date input: "" and null mean "no date". */
export const optionalDateOnly = (value: string | null | undefined): Date | null =>
    value ? dateOnlyToDate(value) : null;

/** Date -> "YYYY-MM-DD" (UTC). */
export const toDateOnly = (value: Date): string => value.toISOString().slice(0, 10);

export const toOptionalDateOnly = (value: Date | null | undefined): string | null =>
    value ? toDateOnly(value) : null;

/** "YYYY-MM-DD" shifted by whole days. */
export const shiftDateOnly = (value: string, days: number): string =>
    toDateOnly(new Date(dateOnlyToDate(value).getTime() + days * DAY_MS));

/** First day of the week that contains the date ("YYYY-MM-DD"). `weekStartsOn`: 0 = Sunday, 1 = Monday, 6 = Saturday. */
export const startOfWeek = (value: string, weekStartsOn: number): string => {
    const weekday = dateOnlyToDate(value).getUTCDay(); // 0 = Sunday
    return shiftDateOnly(value, -((weekday - weekStartsOn + 7) % 7));
};

/** Whole days from `from` to `to` (both "YYYY-MM-DD"). */
export const daysBetweenDateOnly = (from: string, to: string): number =>
    Math.round((dateOnlyToDate(to).getTime() - dateOnlyToDate(from).getTime()) / DAY_MS);

/** Empty or whitespace-only text becomes null. */
export const emptyToNull = (value: string | null | undefined): string | null => {
    const trimmed = value?.trim() ?? "";
    return trimmed === "" ? null : trimmed;
};
