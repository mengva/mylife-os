import type { Context as HonoContext } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { AppEnv } from "@/server/server/trpc/trpc.context";
import type { UserRoleDto } from "@/server/interfaces/interface.constants";
import {
    type AuthContext,
    buildAuthContextFromRequest,
} from "@/server/modules/auth/core/context/auth.context";
import {
    type AuthServiceResult,
    executeCookieOperationsOnHono,
} from "@/server/modules/auth/core/cookie/auth.cookie";
import { AuthError, getClientMessage, mapAuthError } from "@/server/modules/auth/core/error/auth.error";
import { getAuthMiddlewareMessage } from "@/server/locales/auth/locale.auth.middleware";
import { tRPCAuthServices } from "../auth.services";
import type {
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
// REST Auth Controller
// ---------------------------------------------------------------------------

export class restAuthController {
    /**
     * Builds AuthContext from Hono Context, invokes the shared service, executes
     * any requested cookie operations, and maps AuthError to HTTP status codes.
     */
    private static async run<T>(
        c: HonoContext<AppEnv>,
        handler: (authContext: AuthContext) => Promise<AuthServiceResult<T>>
    ) {
        try {
            const authContext = await buildAuthContextFromRequest(c);
            const result = await handler(authContext);

            if (result.cookies.length > 0) {
                executeCookieOperationsOnHono(c, result.cookies);
            }

            if (result.clearUserInfo) {
                c.set("userInfo", {
                    userId: "",
                    role: "" as UserRoleDto,
                    sessionId: "",
                    deviceId: "",
                });
            }

            return c.json(result.response, 200);
        } catch (error) {
            if (error instanceof AuthError) {
                const { httpCode } = mapAuthError(error);
                if (httpCode >= 500) console.error("[auth]", error);
                return c.json(
                    {
                        success: false,
                        message: getClientMessage(error, c.get("locale")),
                        // Same field-specific messages as the tRPC error data
                        ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
                    },
                    httpCode as ContentfulStatusCode
                );
            }

            console.error("[auth]", error);
            return c.json(
                {
                    success: false,
                    message: getAuthMiddlewareMessage(c.get("locale"), "internalError"),
                },
                500
            );
        }
    }

    public static async session(c: HonoContext<AppEnv>) {
        return this.run(c, (authContext) => tRPCAuthServices.session(authContext));
    }

    public static async signIn(c: HonoContext<AppEnv>, input: ZodValidationSignIn) {
        return this.run(c, (authContext) => tRPCAuthServices.signIn(authContext, input));
    }

    public static async signOut(c: HonoContext<AppEnv>) {
        return this.run(c, (authContext) => tRPCAuthServices.signOut(authContext));
    }

    public static async verifyOtp(c: HonoContext<AppEnv>, input: ZodValidationVerifyOtpInput) {
        return this.run(c, (authContext) => tRPCAuthServices.verifyOtp(authContext, input));
    }

    public static async resendOtp(c: HonoContext<AppEnv>) {
        return this.run(c, (authContext) => tRPCAuthServices.resendOtp(authContext));
    }

    public static async revokeDevice(c: HonoContext<AppEnv>, input: ZodValidationRevokeDeviceInput) {
        return this.run(c, (authContext) => tRPCAuthServices.revokeDevice(authContext, input));
    }

    public static async sendCodeSignInOTP(c: HonoContext<AppEnv>, input: ZodValidationSendOTPToEmail) {
        return this.run(c, (authContext) => tRPCAuthServices.sendCodeSignInOTP(authContext, input));
    }

    public static async resendCodeSignInOTP(c: HonoContext<AppEnv>) {
        return this.run(c, (authContext) => tRPCAuthServices.resendCodeSignInOTP(authContext));
    }

    public static async signInOTP(c: HonoContext<AppEnv>, input: ZodValidationSignInOTP) {
        return this.run(c, (authContext) => tRPCAuthServices.signInOTP(authContext, input));
    }

    public static async sendResetPasswordOTP(c: HonoContext<AppEnv>, input: ZodValidationSendOTPToEmail) {
        return this.run(c, (authContext) => tRPCAuthServices.sendResetPasswordOTP(authContext, input));
    }

    public static async resendResetPasswordOTP(c: HonoContext<AppEnv>) {
        return this.run(c, (authContext) => tRPCAuthServices.resendResetPasswordOTP(authContext));
    }

    public static async resetPassword(c: HonoContext<AppEnv>, input: ZodValidationServerResetPassword) {
        return this.run(c, (authContext) => tRPCAuthServices.resetPassword(authContext, input));
    }

    // ───────── Self-registration ─────────

    public static registrationStatus(c: HonoContext<AppEnv>) {
        return c.json(tRPCAuthServices.registrationStatus(), 200);
    }

    public static async register(c: HonoContext<AppEnv>, input: ZodValidationRegister) {
        return this.run(c, (authContext) => tRPCAuthServices.register(authContext, input));
    }

    public static async resendRegisterCode(c: HonoContext<AppEnv>) {
        return this.run(c, (authContext) => tRPCAuthServices.resendRegisterCode(authContext));
    }

    public static async verifyRegister(c: HonoContext<AppEnv>, input: ZodValidationVerifyRegister) {
        return this.run(c, (authContext) => tRPCAuthServices.verifyRegister(authContext, input));
    }
}
