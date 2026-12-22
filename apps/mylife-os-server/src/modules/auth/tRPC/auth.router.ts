import { guestProcedure, protectedProcedure, publicProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { tRPCAuthController } from "./auth.controller";
import {
    ZodValidationRevokeDevice,
    zodValidationSendOTPToEmail,
    zodValidationServerResetPassword,
    zodValidationSignIn,
    zodValidationSignInOTP,
    zodValidationVerifyOtp,
} from "@/server/packages/schema/auth";

export const tRPCUserAuthRouter = router({
    getSession: protectedProcedure
        .query(({ ctx }) => tRPCAuthController.session(ctx)),

    signIn: guestProcedure
        .input(zodValidationSignIn)
        .mutation(({ ctx, input }) => tRPCAuthController.signIn(ctx, input)),

    verifyOtp: guestProcedure
        .input(zodValidationVerifyOtp)
        .mutation(({ ctx, input }) => tRPCAuthController.verifyOtp(ctx, input)),

    // No .input(): the challenge is read from the cookie.
    resendOtp: guestProcedure
        .mutation(({ ctx }) => tRPCAuthController.resendOtp(ctx)),

    revokeDevice: protectedProcedure
        .input(ZodValidationRevokeDevice)
        .mutation(({ ctx, input }) => tRPCAuthController.revokeDevice(ctx, input)),

    // Public on purpose: must clear an invalid/expired cookie too.
    // The service revokes the DB session only after a full device-signature check.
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

    // Reset password: email -> code + new password. The reset session lives in a cookie.
    sendResetPasswordOTP: guestProcedure
        .input(zodValidationSendOTPToEmail)
        .mutation(({ ctx, input }) => tRPCAuthController.sendResetPasswordOTP(ctx, input)),

    resendResetPasswordOTP: guestProcedure
        .mutation(({ ctx }) => tRPCAuthController.resendResetPasswordOTP(ctx)),

    resetPassword: guestProcedure
        .input(zodValidationServerResetPassword)
        .mutation(({ ctx, input }) => tRPCAuthController.resetPassword(ctx, input)),
});