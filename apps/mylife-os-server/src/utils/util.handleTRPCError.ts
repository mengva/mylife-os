import { TRPCError } from "@trpc/server";
import { AppError } from "./util.errors";
import { ERROR_MAP } from "./util.errorMapper";
import { ErrorCode } from "./util.variable";
import { getAuthMiddlewareMessage } from "@/server/locales/auth/locale.auth.middleware";
import type { Locale } from "@workspace/shared/locale/common";

export class tRPCErrorHelper {
    public static message(message: string, code: ErrorCode) {
        throw new TRPCError({
            code,
            message
        });
    }

    /**
     * Errors raised on purpose keep their code and message. An internal error can carry database
     * or Redis details, so the client gets a generic text; the original stays in `cause` for the log.
     */
    public static tRPCError(error: unknown, locale?: Locale): never {
        if (error instanceof TRPCError) {
            throw error;
        }

        const code = error instanceof AppError ? ERROR_MAP[error.code]?.trpcCode : undefined;
        if (error instanceof AppError && code && code !== "INTERNAL_SERVER_ERROR") {
            throw new TRPCError({
                code,
                message: error.message,
                cause: error,
            });
        }

        throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: getAuthMiddlewareMessage(locale, "internalError"),
            cause: error,
        });
    }
}
