import { TRPCError } from "@trpc/server";
import type { MyContext } from "@/server/server/trpc/trpc.context";
import { AppError } from "@/server/utils/util.errors";
import { tRPCErrorHelper } from "@/server/utils/util.handleTRPCError";
import { getReportsMessage } from "@/server/locales/reports/locale.reports";
import type { Locale } from "@workspace/shared/locale/common";

// Helpers for the reports module.

export interface ReportsActor {
    userId: string;
    locale: Locale;
}

export const toReportsActor = (ctx: MyContext): ReportsActor => ({
    userId: ctx.userInfo.userId,
    locale: ctx.locale,
});

/**
 * Runs a reports controller call. Known errors keep their code and message; any
 * other error is logged and returned as a generic message.
 */
export const runReports = async <T>(actor: ReportsActor, handler: () => Promise<T>): Promise<T> => {
    try {
        return await handler();
    } catch (error) {
        if (error instanceof TRPCError || error instanceof AppError) {
            return tRPCErrorHelper.tRPCError(error);
        }
        console.error("[reports]", error);
        throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: getReportsMessage(actor.locale, "serverError"),
            cause: error,
        });
    }
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** First day (00:00 UTC) of the month `offset` months from (year, month). Month is 1-12. */
export const monthStart = (year: number, month: number, offset = 0): Date =>
    new Date(Date.UTC(year, month - 1 + offset, 1));

/** Date -> "YYYY-MM-DD" (UTC). */
export const toDateKey = (value: Date): string => value.toISOString().slice(0, 10);

/** Date -> "YYYY-MM" (UTC). */
export const toMonthKey = (value: Date): string => value.toISOString().slice(0, 7);

/** Whole days in [start, end). */
export const daysBetween = (start: Date, end: Date): number =>
    Math.max(0, Math.round((end.getTime() - start.getTime()) / DAY_MS));

export const addDays = (value: Date, days: number): Date => new Date(value.getTime() + days * DAY_MS);

/** 00:00 UTC of the given instant's calendar day. */
export const startOfUtcDay = (value: Date): Date =>
    new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));

/** Percentage change from `previous` to `current`; null when there is nothing to compare with. */
export const percentChange = (current: number, previous: number): number | null =>
    previous === 0 ? null : Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10;
