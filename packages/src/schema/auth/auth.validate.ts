import { z } from "zod";
import { zodValidationDeviceId } from "../common/common.variables";
import type { Locale } from "../../locale/common/common.locale.type";
import { getValidationMessage } from "../../locale/auth/auth.locale.validate";
import {
    getCommonValidation,
    zodValidationConfirmPassword,
    zodValidationClientNonce,
    zodValidationClientTimestamp,
    zodValidationDeviceName,
    zodValidationDeviceSignature,
    zodValidationDefaultPublicKeyAlgorithm,
    zodValidationEmail,
    zodValidationFullName,
    zodValidationGender,
    zodValidationOTPCode,
    zodValidationPassword,
    zodValidationPhoneNumber,
    zodValidationOptionalPublicKey,
    zodValidationOptionalPublicKeyAlgorithm,
    zodValidationPublicKey,
    zodValidationWhatsAppPhoneNumber,
} from "./auth.variables";

const withMatchingPasswords = <T extends z.ZodRawShape>(schema: z.ZodObject<T>) =>
    schema.refine(
        (data: Record<string, unknown>) => data.password === data.confirmPassword,
        {
            message: "Confirm password must match password",
            path: ["confirmPassword"],
        }
    );

export const zodValidationSignIn = z.object({
    email: zodValidationEmail,
    password: zodValidationPassword,
    deviceId: zodValidationDeviceId.optional(),
    deviceName: zodValidationDeviceName,
    clientTimestamp: zodValidationClientTimestamp,
    clientNonce: zodValidationClientNonce,
    deviceSignature: zodValidationDeviceSignature,
});

export const zodValidationVerifyOtp = z.object({
    otp: zodValidationOTPCode,
    publicKey: zodValidationPublicKey,
    publicKeyAlgorithm: zodValidationDefaultPublicKeyAlgorithm,
    deviceName: zodValidationDeviceName,
}).strict();

export const ZodValidationResendOtp = z.object({}).strict();

export const ZodValidationRevokeDevice = z.object({
    deviceId: zodValidationDeviceId,
});

export const zodValidationSignInOTP = z.object({
    code: zodValidationOTPCode,
    publicKey: zodValidationOptionalPublicKey,
    publicKeyAlgorithm: zodValidationOptionalPublicKeyAlgorithm,
    deviceName: zodValidationDeviceName,
});

export const zodValidationSignUp = withMatchingPasswords(
    z.object({
        fullName: zodValidationFullName,
        email: zodValidationEmail,
        gender: zodValidationGender,
        whatsappNumber: zodValidationWhatsAppPhoneNumber,
        phoneNumber: zodValidationPhoneNumber,
        password: zodValidationPassword,
        confirmPassword: zodValidationConfirmPassword,
    })
);

export const zodValidationSendOTPToEmail = z.object({
    email: zodValidationEmail,
});

export const zodValidationVerifyPhoneNumber = z.object({
    phoneNumber: zodValidationPhoneNumber,
});

export const zodValidationVerifyOtpCode = z.object({
    email: zodValidationEmail,
    code: zodValidationOTPCode,
});

// Used for reset password forms on client side where user enters new password + confirm password
export const zodValidationClientResetPassword = withMatchingPasswords(
    z.object({
        code: zodValidationOTPCode,
        password: zodValidationPassword,
        confirmPassword: zodValidationConfirmPassword,
    })
);

export const zodValidationServerResetPassword = z.object({
    code: zodValidationOTPCode,
    password: zodValidationPassword,
});

// ---------------------------------------------------------------------------
// Locale-aware schemas for the email-code sign-in and reset-password forms.
// Same rules as the English exports above; only the messages are translated.
// ---------------------------------------------------------------------------

export const getAuthOtpValidation = (locale?: Locale) => {
    const {
        zodValidationEmail: email,
        zodValidationOTPCode: code,
        zodValidationPassword: password,
        zodValidationConfirmPassword: confirmPassword,
    } = getCommonValidation(locale);

    return {
        zodValidationSendOTPToEmail: z.object({ email }),
        zodValidationOTPCodeForm: z.object({ code }),
        zodValidationClientResetPassword: z
            .object({ code, password, confirmPassword })
            .refine((data) => data.password === data.confirmPassword, {
                message: getValidationMessage(locale, "confirmMismatch"),
                path: ["confirmPassword"],
            }),
    };
};

export type ZodValidationOTPCodeForm = z.infer<
    ReturnType<typeof getAuthOtpValidation>["zodValidationOTPCodeForm"]
>;

export type ZodValidationSignIn = z.infer<typeof zodValidationSignIn>;
export type ZodValidationVerifyOtpInput = z.infer<typeof zodValidationVerifyOtp>;
export type ZodValidationResendOtpInput = z.infer<typeof ZodValidationResendOtp>;
export type ZodValidationRevokeDeviceInput = z.infer<
    typeof ZodValidationRevokeDevice
>;
export type ZodValidationSignInOTP = z.infer<typeof zodValidationSignInOTP>;
export type ZodValidationSignUp = z.infer<typeof zodValidationSignUp>;
export type ZodValidationSendOTPToEmail = z.infer<
    typeof zodValidationSendOTPToEmail
>;
export type ZodValidationVerifyPhoneNumber = z.infer<
    typeof zodValidationVerifyPhoneNumber
>;
export type ZodValidationVerifyOtpCode = z.infer<
    typeof zodValidationVerifyOtpCode
>;
export type ZodValidationClientResetPassword = z.infer<
    typeof zodValidationClientResetPassword
>;
export type ZodValidationServerResetPassword = z.infer<
    typeof zodValidationServerResetPassword
>;
