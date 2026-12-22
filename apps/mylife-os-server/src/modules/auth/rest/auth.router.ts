import { restAuthController } from "./auth.controller";
import {
    ZodValidationRevokeDevice,
    zodValidationSendOTPToEmail,
    zodValidationServerResetPassword,
    zodValidationSignIn,
    zodValidationSignInOTP,
    zodValidationVerifyOtp,
} from "@/server/packages/schema/auth";
import { createRouter } from "@/server/server/rest/rest.procedures";
import { parseBody } from "@/server/utils/util.restValidate";

// guestProcedure already includes preventReAuth, and protectedProcedure already includes requireAuth
// so there is no need to add redundant middleware to each route
const { router, protectedProcedure, guestProcedure } = createRouter();

// ───────── Protected ─────────
protectedProcedure.get("/session", (c) => restAuthController.session(c));

// Public on purpose: must clear an invalid/expired cookie too.
// The service revokes the DB session only after a full device-signature check.
protectedProcedure.post("/signOut", (c) => restAuthController.signOut(c));

protectedProcedure.post("/revokeDevice", async (c) => {
    const parsed = await parseBody(c, ZodValidationRevokeDevice);
    if (!parsed.success) return parsed.response;
    return restAuthController.revokeDevice(c, parsed.data);
});

// ───────── Guest ─────────
guestProcedure.post("/signIn", async (c) => {
    const parsed = await parseBody(c, zodValidationSignIn);
    if (!parsed.success) return parsed.response;
    return restAuthController.signIn(c, parsed.data);
});

guestProcedure.post("/verifyOtp", async (c) => {
    const parsed = await parseBody(c, zodValidationVerifyOtp);
    if (!parsed.success) return parsed.response;
    return restAuthController.verifyOtp(c, parsed.data);
});

guestProcedure.post("/resendOtp", (c) => restAuthController.resendOtp(c));

guestProcedure.post("/sendCodeSignInOTP", async (c) => {
    const parsed = await parseBody(c, zodValidationSendOTPToEmail);
    if (!parsed.success) return parsed.response;
    return restAuthController.sendCodeSignInOTP(c, parsed.data);
});

guestProcedure.post("/resendCodeSignInOTP", (c) =>
    restAuthController.resendCodeSignInOTP(c)
);

guestProcedure.post("/signInOTP", async (c) => {
    const parsed = await parseBody(c, zodValidationSignInOTP);
    if (!parsed.success) return parsed.response;
    return restAuthController.signInOTP(c, parsed.data);
});

// ───────── Reset password ─────────
guestProcedure.post("/sendResetPasswordOTP", async (c) => {
    const parsed = await parseBody(c, zodValidationSendOTPToEmail);
    if (!parsed.success) return parsed.response;
    return restAuthController.sendResetPasswordOTP(c, parsed.data);
});

guestProcedure.post("/resendResetPasswordOTP", (c) =>
    restAuthController.resendResetPasswordOTP(c)
);

guestProcedure.post("/resetPassword", async (c) => {
    const parsed = await parseBody(c, zodValidationServerResetPassword);
    if (!parsed.success) return parsed.response;
    return restAuthController.resetPassword(c, parsed.data);
});

export default router;