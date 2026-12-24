import { TRPCError } from "@trpc/server";
import type { MyContext } from "@/server/server/trpc/trpc.context";
import { AppError } from "@/server/utils/util.errors";
import { tRPCErrorHelper } from "@/server/utils/util.handleTRPCError";
import type { ErrorCode } from "@/server/utils/util.variable";
import { getDailyLifeMessage, type DailyLifeMessageKey } from "@/server/locales/daily-life/locale.dailyLife";
import type { Locale } from "@workspace/shared/locale/common";

// Helpers shared by daily-life activities and journal (services and controllers).

export interface DailyLifeActor {
    userId: string;
    locale: Locale;
}

export const toDailyLifeActor = (ctx: MyContext): DailyLifeActor => ({
    userId: ctx.userInfo.userId,
    locale: ctx.locale,
});

/** Throws a localized AppError (mapped to a TRPCError by `runDailyLife`). */
export const dailyLifeError = (actor: DailyLifeActor, key: DailyLifeMessageKey, code: ErrorCode): never => {
    throw new AppError(getDailyLifeMessage(actor.locale, key), code);
};

/**
 * Runs a daily-life controller call. AppError keeps its code and message;
 * any other error is logged and returned as a generic message.
 */
export const runDailyLife = async <T>(actor: DailyLifeActor, handler: () => Promise<T>): Promise<T> => {
    try {
        return await handler();
    } catch (error) {
        if (error instanceof TRPCError || error instanceof AppError) {
            return tRPCErrorHelper.tRPCError(error);
        }
        console.error("[daily-life]", error);
        throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: getDailyLifeMessage(actor.locale, "serverError"),
            cause: error,
        });
    }
};

/** Successful mutation response (same shape as HandlerSuccess.success). */
export const dailyLifeSuccess = <T>(actor: DailyLifeActor, key: DailyLifeMessageKey, data: T) => ({
    success: true as const,
    message: getDailyLifeMessage(actor.locale, key),
    data,
});

/** Prisma unique-constraint violation. */
export const isUniqueViolation = (error: unknown): boolean =>
    typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";

/** "YYYY-MM-DD" -> Date at 00:00 UTC (for @db.Date columns). */
export const dateOnlyToDate = (value: string): Date => new Date(`${value}T00:00:00.000Z`);

/** Date -> "YYYY-MM-DD" (UTC; @db.Date columns hold 00:00 UTC). */
export const toDateOnly = (value: Date): string => value.toISOString().slice(0, 10);

/** Empty or whitespace-only text becomes null. */
export const emptyToNull = (value: string | null | undefined): string | null => {
    const trimmed = value?.trim() ?? "";
    return trimmed === "" ? null : trimmed;
};
