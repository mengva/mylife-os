import { MyContext } from "@/server/server/trpc/trpc.context";
import { ServerResponseDto } from "@/server/interfaces/interface.constants";
import { tRPCAuthServices } from "./auth.services";
import { ZodValidationResendOtpInput, ZodValidationRevokeDeviceInput, ZodValidationSendOTPToEmail, ZodValidationSignIn, ZodValidationSignInOTP, ZodValidationVerifyOtpInput } from "@/server/packages/schema/auth/auth.schema";

export class tRPCAuthController {

    public static async session(ctx: MyContext) {
        return tRPCAuthServices.session(ctx);
    }

    public static async signIn(ctx: MyContext, input: ZodValidationSignIn): Promise<ServerResponseDto> {
        ctx.bodyInfo = input;
        return tRPCAuthServices.signIn(ctx);
    }

    public static async verifyOtp(ctx: MyContext, input: ZodValidationVerifyOtpInput): Promise<ServerResponseDto> {
        ctx.bodyInfo = input;
        return tRPCAuthServices.verifyOtp(ctx);
    }

    public static async resendOtp(ctx: MyContext, input: ZodValidationResendOtpInput): Promise<ServerResponseDto> {
        ctx.bodyInfo = input;
        return tRPCAuthServices.resendOtp(ctx);
    }

    public static async revokeDevice(ctx: MyContext, input: ZodValidationRevokeDeviceInput): Promise<ServerResponseDto> {
        ctx.bodyInfo = input;
        return tRPCAuthServices.revokeDevice(ctx);
    }

    public static async signOut(ctx: MyContext): Promise<ServerResponseDto> {
        return tRPCAuthServices.signOut(ctx);
    }

    public static async sendCodeSignInOTP(ctx: MyContext, input: ZodValidationSendOTPToEmail): Promise<ServerResponseDto> {
        ctx.bodyInfo = input;
        return tRPCAuthServices.sendCodeSignInOTP(ctx);
    }

    public static async resendCodeSignInOTP(ctx: MyContext): Promise<ServerResponseDto> {
        return tRPCAuthServices.resendCodeSignInOTP(ctx);
    }

    public static async signInOTP(ctx: MyContext, input: ZodValidationSignInOTP): Promise<ServerResponseDto> {
        ctx.bodyInfo = input;
        return tRPCAuthServices.signInOTP(ctx);
    }
}