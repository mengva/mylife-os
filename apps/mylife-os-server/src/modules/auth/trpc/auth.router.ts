import {
    guestProcedure,
    localizedInput,
    protectedProcedure,
    publicProcedure,
    router,
} from "@/server/server/trpc/trpc.procedures";
import { tRPCAuthController } from "./auth.controller";
import {
    getAuthChangePasswordValidation,
    getAuthRegisterValidation,
    ZodValidationRevokeDevice,
    zodValidationSendOTPToEmail,
    zodValidationServerResetPassword,
    zodValidationSignIn,
    zodValidationSignInOTP,
    zodValidationVerifyOtp,
} from "@workspace/shared/schema/auth";
import type { Locale } from "@workspace/shared/locale/common";

// Register schemas per locale, built once: validation errors come back in the user's language.
const registerSchemas = {
    en: getAuthRegisterValidation("en"),
    lo: getAuthRegisterValidation("lo"),
    th: getAuthRegisterValidation("th"),
    zh: getAuthRegisterValidation("zh"),
} satisfies Record<Locale, ReturnType<typeof getAuthRegisterValidation>>;

const changePasswordSchemas = {
    en: getAuthChangePasswordValidation("en").zodValidationChangePassword,
    lo: getAuthChangePasswordValidation("lo").zodValidationChangePassword,
    th: getAuthChangePasswordValidation("th").zodValidationChangePassword,
    zh: getAuthChangePasswordValidation("zh").zodValidationChangePassword,
} satisfies Record<Locale, ReturnType<typeof getAuthChangePasswordValidation>["zodValidationChangePassword"]>;

export const tRPCAuthRouter = router({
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

    // While signed in: needs the current password, and signs out every other device.
    changePassword: protectedProcedure
        .use(localizedInput((locale) => changePasswordSchemas[locale]))
        .input(changePasswordSchemas.en)
        .mutation(({ ctx, input }) => tRPCAuthController.changePassword(ctx, input)),

    // Self-registration: details -> email code -> USER account, signed in on this device.
    // The role is never read from the request; the server always creates USER.
    // Public on purpose: the register page asks whether registration is open (PUBLIC_REGISTRATION).
    registrationStatus: publicProcedure
        .query(() => tRPCAuthController.registrationStatus()),

    register: guestProcedure
        .use(localizedInput((locale) => registerSchemas[locale].zodValidationRegister))
        .input(registerSchemas.en.zodValidationRegister)
        .mutation(({ ctx, input }) => tRPCAuthController.register(ctx, input)),

    // No .input(): the pending registration is read from the cookie.
    resendRegisterCode: guestProcedure
        .mutation(({ ctx }) => tRPCAuthController.resendRegisterCode(ctx)),

    verifyRegister: guestProcedure
        .use(localizedInput((locale) => registerSchemas[locale].zodValidationVerifyRegister))
        .input(registerSchemas.en.zodValidationVerifyRegister)
        .mutation(({ ctx, input }) => tRPCAuthController.verifyRegister(ctx, input)),
});