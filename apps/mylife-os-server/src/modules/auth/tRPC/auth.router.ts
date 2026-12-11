
import { ZodValidationResendOtp, ZodValidationRevokeDevice, zodValidationSendOTPToEmail, zodValidationSignIn, zodValidationSignInOTP, zodValidationVerifyOtp } from "@/server/packages/schema/auth/auth.validate";
import { tRPCAuthController } from "./auth.controller";
import { guestProcedure, protectedProcedure, publicProcedure, router } from "@/server/server/trpc/trpc.procedures";

export const tRPCUserAuthRouter = router({
    getSession: protectedProcedure.query(async ({ ctx }) => {
        return await tRPCAuthController.session(ctx);
    }),

    signIn: guestProcedure
        .input(zodValidationSignIn)
        .mutation(({ ctx, input }) => tRPCAuthController.signIn(ctx, input)),

    verifyOtp: publicProcedure
        .input(zodValidationVerifyOtp)
        .mutation(({ ctx, input }) => tRPCAuthController.verifyOtp(ctx, input)),

    resendOtp: publicProcedure
        .input(ZodValidationResendOtp)
        .mutation(({ ctx, input }) => tRPCAuthController.resendOtp(ctx, input)),

    revokeDevice: protectedProcedure
        .input(ZodValidationRevokeDevice)
        .mutation(({ ctx, input }) => tRPCAuthController.revokeDevice(ctx, input)),

    signOut: publicProcedure
        .mutation(({ ctx }) => tRPCAuthController.signOut(ctx)),

    sendCodeSignInOTP: guestProcedure
        .input(zodValidationSendOTPToEmail)
        .mutation(({ ctx, input }) => tRPCAuthController.sendCodeSignInOTP(ctx, input)),

    resendCodeSignInOTP: guestProcedure
        .mutation(({ ctx }) => tRPCAuthController.resendCodeSignInOTP(ctx)),

    signInOTP: guestProcedure
        .input(zodValidationSignInOTP)
        .mutation(({ ctx, input }) => tRPCAuthController.signInOTP(ctx, input)),
});