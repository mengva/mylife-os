import { TRPCError } from "@trpc/server";
import { ErrorCode } from "./util.variable";
import { ErrorHandler } from "@/server/packages/utils/util.handleError";

export class tRPCErrorServices {
    public static message(message: string, code: ErrorCode) {
        throw new TRPCError({
            code,
            message
        });
    }

    public static tRPCError(error: ErrorCode) {
        const message = ErrorHandler.getErrorMessage(error);
        if (error instanceof TRPCError) {
            let code = error.code as ErrorCode;
            throw this.message(message, code);
        }
        throw new Error(message);
    }
}