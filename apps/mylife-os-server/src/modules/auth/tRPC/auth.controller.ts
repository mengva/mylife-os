import { MyContext } from "@/server/server/trpc/trpc.context";
import { ServerResponseDto } from "@/server/interfaces/interface.constants";
import { tRPCAuthServices } from "./auth.services";
import type {
    ZodValidationRevokeDeviceInput,
    ZodValidationSendOTPToEmail,
    ZodValidationSignIn,
    ZodValidationSignInOTP,
    ZodValidationVerifyOtpInput,
} from "@/server/packages/schema/auth/auth.validate";

export class tRPCAuthController {

    public static async session(ctx: MyContext): Promise<ServerResponseDto> {
        return tRPCAuthServices.session(ctx);
    }

    public static async signIn(ctx: MyContext, input: ZodValidationSignIn): Promise<ServerResponseDto> {
        return tRPCAuthServices.signIn(ctx, input);
    }

    public static async verifyOtp(ctx: MyContext, input: ZodValidationVerifyOtpInput): Promise<ServerResponseDto> {
        return tRPCAuthServices.verifyOtp(ctx, input);
    }

    // No input: the challenge comes from the cookie, the body is not read.
    public static async resendOtp(ctx: MyContext): Promise<ServerResponseDto> {
        return tRPCAuthServices.resendOtp(ctx);
    }

    public static async revokeDevice(ctx: MyContext, input: ZodValidationRevokeDeviceInput): Promise<ServerResponseDto> {
        return tRPCAuthServices.revokeDevice(ctx, input);
    }

    public static async signOut(ctx: MyContext): Promise<ServerResponseDto> {
        return tRPCAuthServices.signOut(ctx);
    }

    public static async sendCodeSignInOTP(ctx: MyContext, input: ZodValidationSendOTPToEmail): Promise<ServerResponseDto> {
        return tRPCAuthServices.sendCodeSignInOTP(ctx, input);
    }

    public static async resendCodeSignInOTP(ctx: MyContext): Promise<ServerResponseDto> {
        return tRPCAuthServices.resendCodeSignInOTP(ctx);
    }

    public static async signInOTP(ctx: MyContext, input: ZodValidationSignInOTP): Promise<ServerResponseDto> {
        return tRPCAuthServices.signInOTP(ctx, input);
    }
}
