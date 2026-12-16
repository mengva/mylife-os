import { TRPCError } from "@trpc/server";
import { AppError } from "./util.errors";
import { ERROR_MAP } from "./util.errorMapper";
import { ErrorCode } from "./util.variable";

export class tRPCErrorServices {
    public static message(message: string, code: ErrorCode) {
        throw new TRPCError({
            code,
            message
        });
    }

    public static tRPCError(error: unknown): never {
        if (error instanceof TRPCError) {
            throw error;
        }

        if (error instanceof AppError) {
            const mapped = ERROR_MAP[error.code];
            throw new TRPCError({
                code: mapped?.trpcCode ?? "INTERNAL_SERVER_ERROR",
                message: error.message,
                cause: error,
            });
        }

        throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: error instanceof Error ? error.message : "Internal Server Error",
            cause: error,
        });
    }
}
