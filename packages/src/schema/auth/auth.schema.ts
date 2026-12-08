import { z } from "zod";
import {
    zodValidationConfirmPassword,
    zodValidationDeviceId,
    zodValidationEmail,
    zodValidationFullName,
    zodValidationGender,
    zodValidationOTPCode,
    zodValidationPassword,
    zodValidationPhoneNumber,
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
    deviceId: z.string().uuid().optional(),
    deviceName: z.string().trim().min(1).max(120).optional(),
    clientTimestamp: z.number().int().positive().optional(),
    clientNonce: z.string().min(8).max(128).optional(),
    deviceSignature: z.string().min(16).max(512).optional(),
});


export const zodValidationVerifyOtp = z.object({
    otp: zodValidationOTPCode,
    publicKey: z.string().min(32).max(2048),
    publicKeyAlgorithm: z.literal("ECDSA_P256_SHA256").default("ECDSA_P256_SHA256"),
    deviceName: z.string().trim().min(1).max(120).optional(),
}).strict();

export const ZodValidationResendOtp = z.object({}).strict();

export const ZodValidationRevokeDevice = z.object({
    deviceId: zodValidationDeviceId,
});

export const zodValidationSignInOTP = z.object({
    code: zodValidationOTPCode,
    publicKey: z.string().min(32).max(2048).optional(),
    publicKeyAlgorithm: z.literal("ECDSA_P256_SHA256").optional(),
    deviceName: z.string().trim().min(1).max(120).optional(),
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