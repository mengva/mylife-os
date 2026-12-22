import { TRPCError } from "@trpc/server";
import type { MyContext } from "@/server/server/trpc/trpc.context";
import { AppError } from "@/server/utils/util.errors";
import { tRPCErrorHelper } from "@/server/utils/util.handleTRPCError";
import { getDashboardMessage } from "@/server/locales/dashboard/locale.dashboard";
import type { Locale } from "@/server/packages/locale/common";

// Helpers for the dashboard module.

export interface DashboardActor {
    userId: string;
    locale: Locale;
}

export const toDashboardActor = (ctx: MyContext): DashboardActor => ({
    userId: ctx.userInfo.userId,
    locale: ctx.locale,
});

/**
 * Runs a dashboard controller call. Known errors keep their code and message; any
 * other error is logged and returned as a generic message.
 */
export const runDashboard = async <T>(actor: DashboardActor, handler: () => Promise<T>): Promise<T> => {
    try {
        return await handler();
    } catch (error) {
        if (error instanceof TRPCError || error instanceof AppError) {
            return tRPCErrorHelper.tRPCError(error);
        }
        console.error("[dashboard]", error);
        throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: getDashboardMessage(actor.locale, "serverError"),
            cause: error,
        });
    }
};
