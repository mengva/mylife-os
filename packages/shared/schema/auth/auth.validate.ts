import { z } from "zod";
import { getUuidValidation, zodValidationDeviceId } from "../common/common.variables";
import type { Locale } from "../../locale/common/common.locale.type";
import { getValidationMessage } from "../../locale/auth/auth.locale.validate";
import {
    getCommonValidation,
    zodValidationConfirmPassword,
    zodValidationDeviceName,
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
    zodValidationRememberMe,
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

// Sign-in form and the signIn procedure. The English export below is what the server uses.
export const getAuthSignInValidation = (locale?: Locale) => {
    const v = getCommonValidation(locale);

    return {
        zodValidationSignIn: z.object({
            email: v.zodValidationEmail,
            password: v.zodValidationSignInPassword,
            deviceId: getUuidValidation(locale).zodValidationDeviceId.optional(),
            deviceName: v.zodValidationDeviceName,
            clientTimestamp: v.zodValidationClientTimestamp,
            clientNonce: v.zodValidationClientNonce,
            deviceSignature: v.zodValidationDeviceSignature,
            rememberMe: v.zodValidationRememberMe,
        }),
    };
};

export const zodValidationSignIn = getAuthSignInValidation("en").zodValidationSignIn;

export const zodValidationVerifyOtp = z.object({
    otp: zodValidationOTPCode,
    publicKey: zodValidationPublicKey,
    publicKeyAlgorithm: zodValidationDefaultPublicKeyAlgorithm,
    deviceName: zodValidationDeviceName,
    rememberMe: zodValidationRememberMe,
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
    rememberMe: zodValidationRememberMe,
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

// ---------------------------------------------------------------------------
// Change password while signed in. Same schema in the form and on the server.
// ---------------------------------------------------------------------------

export const getAuthChangePasswordValidation = (locale?: Locale) => {
    const v = getCommonValidation(locale);

    return {
        zodValidationChangePassword: z
            .object({
                currentPassword: v.zodValidationCurrentPassword,
                password: v.zodValidationPassword,
                confirmPassword: v.zodValidationConfirmPassword,
            })
            .refine((data) => data.password !== data.currentPassword, {
                message: getValidationMessage(locale, "sameAsCurrent"),
                path: ["password"],
            })
            .refine((data) => data.password === data.confirmPassword, {
                message: getValidationMessage(locale, "confirmMismatch"),
                path: ["confirmPassword"],
            }),
    };
};

export type ZodValidationChangePassword = z.infer<
    ReturnType<typeof getAuthChangePasswordValidation>["zodValidationChangePassword"]
>;

// ---------------------------------------------------------------------------
// Self-registration (email code). Same schema in the register form and on the server.
// There is no role field: the server always creates the account with role USER.
// ---------------------------------------------------------------------------

export const getAuthRegisterValidation = (locale?: Locale) => {
    const v = getCommonValidation(locale);

    return {
        zodValidationRegister: z
            .object({
                firstName: v.zodValidationFirstName,
                lastName: v.zodValidationLastName,
                email: v.zodValidationEmail,
                phone: v.zodValidationPhoneNumber,
                password: v.zodValidationPassword,
                confirmPassword: v.zodValidationConfirmPassword,
            })
            .refine((data) => data.password === data.confirmPassword, {
                message: getValidationMessage(locale, "confirmMismatch"),
                path: ["confirmPassword"],
            }),
        /**
         * Code step: the code plus this browser's device key, so the new account is signed in here.
         * rememberMe is chosen on the details step; left out = remembered (the long session).
         */
        zodValidationVerifyRegister: z
            .object({
                code: v.zodValidationOTPCode,
                publicKey: v.zodValidationPublicKey,
                publicKeyAlgorithm: v.zodValidationDefaultPublicKeyAlgorithm,
                deviceName: v.zodValidationDeviceName,
                rememberMe: v.zodValidationRememberMe,
            })
            .strict(),
    };
};

const registerDefaults = getAuthRegisterValidation("en");

export const zodValidationRegister = registerDefaults.zodValidationRegister;
export const zodValidationVerifyRegister = registerDefaults.zodValidationVerifyRegister;

export type ZodValidationRegisterInput = z.input<typeof zodValidationRegister>;
export type ZodValidationRegister = z.output<typeof zodValidationRegister>;
export type ZodValidationVerifyRegister = z.output<typeof zodValidationVerifyRegister>;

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
