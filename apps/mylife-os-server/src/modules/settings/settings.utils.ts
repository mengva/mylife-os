import { TRPCError } from "@trpc/server";
import type { MyContext } from "@/server/server/trpc/trpc.context";
import { AppError } from "@/server/utils/util.errors";
import { tRPCErrorHelper } from "@/server/utils/util.handleTRPCError";
import type { ErrorCode } from "@/server/utils/util.variable";
import { getSettingsMessage, type SettingsMessageKey } from "@/server/locales/settings/locale.settings";
import type { Locale } from "@workspace/shared/locale/common";

// Helpers shared by profile, preferences, activity history and backup (services and controllers).

export interface SettingsActor {
    userId: string;
    locale: Locale;
    /** Request metadata stored with audit entries. */
    ipAddress: string | null;
    userAgent: string | null;
}

export const toSettingsActor = (ctx: MyContext): SettingsActor => ({
    userId: ctx.userInfo.userId,
    locale: ctx.locale,
    ipAddress: ctx.ip && ctx.ip !== "unknown" ? ctx.ip : null,
    userAgent: ctx.userAgent || null,
});

/** Throws a localized AppError (mapped to a TRPCError by `runSettings`). */
export const settingsError = (actor: SettingsActor, key: SettingsMessageKey, code: ErrorCode): never => {
    throw new AppError(getSettingsMessage(actor.locale, key), code);
};

/**
 * Runs a settings controller call. AppError keeps its code and message;
 * any other error is logged and returned as a generic message.
 */
export const runSettings = async <T>(actor: SettingsActor, handler: () => Promise<T>): Promise<T> => {
    try {
        return await handler();
    } catch (error) {
        if (error instanceof TRPCError || error instanceof AppError) {
            return tRPCErrorHelper.tRPCError(error);
        }
        console.error("[settings]", error);
        throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: getSettingsMessage(actor.locale, "serverError"),
            cause: error,
        });
    }
};

/** Successful mutation response (same shape as HandlerSuccess.success). */
export const settingsSuccess = <T>(actor: SettingsActor, key: SettingsMessageKey, data: T) => ({
    success: true as const,
    message: getSettingsMessage(actor.locale, key),
    data,
});

/** Empty or whitespace-only text becomes null. */
export const emptyToNull = (value: string | null | undefined): string | null => {
    const trimmed = value?.trim() ?? "";
    return trimmed === "" ? null : trimmed;
};

/** "YYYY-MM-DD" -> Date at 00:00 UTC (for @db.Date columns). */
export const dateOnlyToDate = (value: string): Date => new Date(`${value}T00:00:00.000Z`);

/** Date -> "YYYY-MM-DD" (UTC), or null. */
export const toOptionalDateOnly = (value: Date | null | undefined): string | null =>
    value ? value.toISOString().slice(0, 10) : null;

/**
 * Compares two flat records and returns the keys whose values differ, with the
 * old and new values of only those keys (for audit entries).
 */
export const diffRecords = <T extends Record<string, unknown>>(before: T, after: T) => {
    const changedFields = Object.keys(after).filter(
        (key) => JSON.stringify(before[key] ?? null) !== JSON.stringify(after[key] ?? null)
    );
    const pick = (source: T) => Object.fromEntries(changedFields.map((key) => [key, source[key] ?? null]));
    return { changedFields, oldData: pick(before), newData: pick(after) };
};
