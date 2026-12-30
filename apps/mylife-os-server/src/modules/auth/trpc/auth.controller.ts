import { TRPCError } from "@trpc/server";
import { MyContext } from "@/server/server/trpc/trpc.context";
import { ServerResponseDto, UserRoleDto } from "@/server/interfaces/interface.constants";
import { AuthError, getClientMessage } from "@/server/modules/auth/core/error/auth.error";
import { getAuthMiddlewareMessage } from "@/server/locales/auth/locale.auth.middleware";
import {
    type AuthContext,
    buildAuthContextFromTRPC,
} from "@/server/modules/auth/core/context/auth.context";
import {
    type AuthServiceResult,
    executeCookieOperationsOnTRPC,
} from "@/server/modules/auth/core/cookie/auth.cookie";
import { tRPCAuthServices } from "../auth.services";
import type {
    ZodValidationChangePassword,
    ZodValidationRegister,
    ZodValidationRevokeDeviceInput,
    ZodValidationSendOTPToEmail,
    ZodValidationServerResetPassword,
    ZodValidationSignIn,
    ZodValidationSignInOTP,
    ZodValidationVerifyOtpInput,
    ZodValidationVerifyRegister,
} from "@workspace/shared/schema/auth";

// ---------------------------------------------------------------------------
// AuthError -> TRPCError
// ---------------------------------------------------------------------------

// Works with any tRPC version: take the code type from TRPCError itself.
type TRPCCode = ConstructorParameters<typeof TRPCError>[0]["code"];

const TRPC_CODES: ReadonlySet<string> = new Set([
    "BAD_REQUEST",
    "UNAUTHORIZED",
    "FORBIDDEN",
    "NOT_FOUND",
    "CONFLICT",
    "PRECONDITION_FAILED",
    "PAYLOAD_TOO_LARGE",
    "TOO_MANY_REQUESTS",
    "TIMEOUT",
    "INTERNAL_SERVER_ERROR",
]);

/** AuthError.code may be any string; tRPC accepts only its own codes. */
const toTRPCCode = (code: unknown): TRPCCode =>
    typeof code === "string" && TRPC_CODES.has(code)
        ? (code as TRPCCode)
        : "INTERNAL_SERVER_ERROR";

export class tRPCAuthController {

    /**
     * Builds the AuthContext and runs the service call. This is the ONLY place that
     * converts errors, so every endpoint behaves the same way.
     */
    private static async run<T>(
        ctx: MyContext,
        handler: (authContext: AuthContext) => Promise<AuthServiceResult<T>>
    ): Promise<T> {
        try {
            const result = await handler(buildAuthContextFromTRPC(ctx));
            if (result.cookies.length > 0) {
                executeCookieOperationsOnTRPC(ctx, result.cookies);
            }
            if (result.clearUserInfo) {
                ctx.userInfo = {
                    userId: "",
                    role: "" as UserRoleDto,
                    sessionId: "",
                    deviceId: "",
                };
            }
            return result.response;
        } catch (error) {
            if (error instanceof TRPCError) {
                throw error;
            }
            if (error instanceof AuthError) {
                throw new TRPCError({
                    code: toTRPCCode(error.code),
                    message: getClientMessage(error, ctx.locale),
                    cause: error,
                });
            }
            // Unknown error: the cause is logged by the tRPC onError handler, never sent to the client.
            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: getAuthMiddlewareMessage(ctx.locale, "internalError"),
                cause: error,
            });
        }
    }

    public static async session(ctx: MyContext): Promise<ServerResponseDto> {
        return this.run(ctx, (authContext) => tRPCAuthServices.session(authContext));
    }

    public static async signIn(ctx: MyContext, input: ZodValidationSignIn): Promise<ServerResponseDto> {
        return this.run(ctx, (authContext) => tRPCAuthServices.signIn(authContext, input));
    }

    public static async verifyOtp(ctx: MyContext, input: ZodValidationVerifyOtpInput): Promise<ServerResponseDto> {
        return this.run(ctx, (authContext) => tRPCAuthServices.verifyOtp(authContext, input));
    }

    // No input: the challenge comes from the cookie, the body is not read.
    public static async resendOtp(ctx: MyContext): Promise<ServerResponseDto> {
        return this.run(ctx, (authContext) => tRPCAuthServices.resendOtp(authContext));
    }

    public static async revokeDevice(ctx: MyContext, input: ZodValidationRevokeDeviceInput): Promise<ServerResponseDto> {
        return this.run(ctx, (authContext) => tRPCAuthServices.revokeDevice(authContext, input));
    }

    public static async signOut(ctx: MyContext): Promise<ServerResponseDto> {
        return this.run(ctx, (authContext) => tRPCAuthServices.signOut(authContext));
    }

    public static async sendCodeSignInOTP(ctx: MyContext, input: ZodValidationSendOTPToEmail): Promise<ServerResponseDto> {
        return this.run(ctx, (authContext) => tRPCAuthServices.sendCodeSignInOTP(authContext, input));
    }

    public static async resendCodeSignInOTP(ctx: MyContext): Promise<ServerResponseDto> {
        return this.run(ctx, (authContext) => tRPCAuthServices.resendCodeSignInOTP(authContext));
    }

    public static async signInOTP(ctx: MyContext, input: ZodValidationSignInOTP): Promise<ServerResponseDto> {
        return this.run(ctx, (authContext) => tRPCAuthServices.signInOTP(authContext, input));
    }

    public static async sendResetPasswordOTP(ctx: MyContext, input: ZodValidationSendOTPToEmail): Promise<ServerResponseDto> {
        return this.run(ctx, (authContext) => tRPCAuthServices.sendResetPasswordOTP(authContext, input));
    }

    public static async resendResetPasswordOTP(ctx: MyContext): Promise<ServerResponseDto> {
        return this.run(ctx, (authContext) => tRPCAuthServices.resendResetPasswordOTP(authContext));
    }

    public static async resetPassword(ctx: MyContext, input: ZodValidationServerResetPassword): Promise<ServerResponseDto> {
        return this.run(ctx, (authContext) => tRPCAuthServices.resetPassword(authContext, input));
    }

    public static async changePassword(ctx: MyContext, input: ZodValidationChangePassword): Promise<ServerResponseDto> {
        return this.run(ctx, (authContext) => tRPCAuthServices.changePassword(authContext, input));
    }

    // ───────── Self-registration ─────────

    public static registrationStatus(): { open: boolean } {
        return tRPCAuthServices.registrationStatus();
    }

    public static async register(ctx: MyContext, input: ZodValidationRegister): Promise<ServerResponseDto> {
        return this.run(ctx, (authContext) => tRPCAuthServices.register(authContext, input));
    }

    public static async resendRegisterCode(ctx: MyContext): Promise<ServerResponseDto> {
        return this.run(ctx, (authContext) => tRPCAuthServices.resendRegisterCode(authContext));
    }

    public static async verifyRegister(ctx: MyContext, input: ZodValidationVerifyRegister): Promise<ServerResponseDto> {
        return this.run(ctx, (authContext) => tRPCAuthServices.verifyRegister(authContext, input));
    }
}
