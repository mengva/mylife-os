import { TRPCError } from "@trpc/server";
import type { MyContext } from "@/server/server/trpc/trpc.context";
import { AppError } from "@/server/utils/util.errors";
import { tRPCErrorHelper } from "@/server/utils/util.handleTRPCError";
import type { ErrorCode } from "@/server/utils/util.variable";
import type { UserRoleDto } from "@/server/interfaces/interface.constants";
import { getAdminMessage, type AdminMessageKey } from "@/server/locales/admin/locale.admin";
import type { Locale } from "@/server/packages/locale/common";

// Helpers shared by admin services and controllers.

export interface AdminActor {
    userId: string;
    /** Role read from the database for this request (see requireAuth). */
    role: UserRoleDto;
    locale: Locale;
    /** Request metadata stored with audit entries. */
    ipAddress: string | null;
    userAgent: string | null;
}

export const toAdminActor = (ctx: MyContext): AdminActor => ({
    userId: ctx.userInfo.userId,
    role: ctx.userInfo.role,
    locale: ctx.locale,
    ipAddress: ctx.ip && ctx.ip !== "unknown" ? ctx.ip : null,
    userAgent: ctx.userAgent || null,
});

/** Throws a localized AppError (mapped to a TRPCError by `runAdmin`). */
export const adminError = (actor: AdminActor, key: AdminMessageKey, code: ErrorCode): never => {
    throw new AppError(getAdminMessage(actor.locale, key), code);
};

/**
 * Runs an admin controller call. AppError keeps its code and message;
 * any other error is logged and returned as a generic message.
 */
export const runAdmin = async <T>(actor: AdminActor, handler: () => Promise<T>): Promise<T> => {
    try {
        return await handler();
    } catch (error) {
        if (error instanceof TRPCError || error instanceof AppError) {
            return tRPCErrorHelper.tRPCError(error);
        }
        console.error("[admin]", error);
        throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: getAdminMessage(actor.locale, "serverError"),
            cause: error,
        });
    }
};

/** Successful mutation response (same shape as HandlerSuccess.success). */
export const adminSuccess = <T>(actor: AdminActor, key: AdminMessageKey, data: T) => ({
    success: true as const,
    message: getAdminMessage(actor.locale, key),
    data,
});
