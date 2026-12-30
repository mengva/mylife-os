import { z } from "zod";
import {
    getValidationLabel,
    getValidationMessage,
    type ValidationLabelKey,
    type ValidationMessageKey,
} from "../../locale/auth/auth.locale.validate";
import { FORBIDDEN_HTML_REGEX, FORBIDDEN_LINK_REGEX } from "../common/common.constants";
import { zodSanitizeInput } from "../common/common.variables";
import type { Locale } from "../../locale/common/common.locale.type";
import {
    PASSWORD_MAX_BYTES,
    PASSWORD_MAX_LENGTH,
    PASSWORD_MIN_LENGTH,
    SIGN_IN_PASSWORD_MAX_LENGTH,
    normalizeLaoMobile,
} from "./auth.constants";

export const buildCommonValidation = (locale: Locale) => {
    const msg = (key: ValidationMessageKey, params?: Record<string, string | number>) =>
        getValidationMessage(locale, key, params);
    const lbl = (key: ValidationLabelKey) => getValidationLabel(locale, key);

    const createRequiredStringSchema = (label: string, minLength = 1) =>
        zodSanitizeInput(label, locale)(
            z
                .string()
                .trim()
                .min(1, msg("required", { label }))
                .min(minLength, msg("minLength", { label, min: minLength }))
        );

    const createPasswordSchema = (
        label: string,
        { requireStrong = true }: { requireStrong?: boolean } = {}
    ) => {
        const schema = z
            .string()
            .min(1, msg("required", { label }))
            .min(PASSWORD_MIN_LENGTH, msg("minLength", { label, min: PASSWORD_MIN_LENGTH }))
            .max(PASSWORD_MAX_LENGTH, msg("tooLong", { label }));

        if (requireStrong) {
            return schema
                .regex(/^(?=.*[a-z])/, msg("lowercase", { label }))
                .regex(/^(?=.*[A-Z])/, msg("uppercase", { label }))
                .regex(/^(?=.*\d)/, msg("number", { label }))
                .regex(/^(?=.*[@$!%*?&])/, msg("special", { label }))
                .refine((value) => new TextEncoder().encode(value).byteLength <= PASSWORD_MAX_BYTES, {
                    message: msg("tooLong", { label }),
                });
        }

        return schema.refine((value) => new TextEncoder().encode(value).byteLength <= PASSWORD_MAX_BYTES, {
            message: msg("tooLong", { label }),
        });
    };

    const createLaoPhoneSchema = (label: string) =>
        z
            .string()
            .trim()
            .min(1, msg("required", { label }))
            .transform(normalizeLaoMobile)
            .refine((val) => /^\+85620\d{8}$/.test(val), {
                message: msg("phoneInvalid", { label }),
            })
            .refine((val) => !FORBIDDEN_HTML_REGEX.test(val), {
                message: msg("noHtml", { label }),
            })
            .refine((val) => !FORBIDDEN_LINK_REGEX.test(val), {
                message: msg("noLinks", { label }),
            });

    const zodValidationStr = createRequiredStringSchema(lbl("input"), 2);

    const zodValidationEmail = zodSanitizeInput(lbl("email"), locale)(
        z
            .string()
            .trim()
            .min(1, msg("required", { label: lbl("email") }))
            .email(msg("invalidEmail"))
    );

    const zodValidationPassword = createPasswordSchema(lbl("password"), {
        requireStrong: false,
    });

    const zodValidationConfirmPassword = createPasswordSchema(lbl("confirmPassword"), {
        requireStrong: false,
    });

    // Checks an existing password, so the rules for new passwords do not apply:
    // accounts created under the older 6-character rule must still get in.
    const createExistingPasswordSchema = (label: string) =>
        z
            .string()
            .min(1, msg("required", { label }))
            .max(SIGN_IN_PASSWORD_MAX_LENGTH, msg("tooLong", { label }));

    const zodValidationSignInPassword = createExistingPasswordSchema(lbl("password"));
    const zodValidationCurrentPassword = createExistingPasswordSchema(lbl("currentPassword"));

    const zodValidationGender = z.enum(["MALE", "FEMALE"]).default("MALE");

    const zodRegistrationPassword = z
        .object({
            password: zodValidationPassword,
            confirmPassword: zodValidationConfirmPassword,
        })
        .refine((data) => data.password === data.confirmPassword, {
            message: msg("confirmMismatch"),
            path: ["confirmPassword"],
        });

    const zodValidationBirthday = z
        .string()
        .min(1, msg("birthdayRequired"))
        .regex(/^\d{4}-\d{2}-\d{2}$/, msg("birthdayFormat"))
        .refine((val) => {
            const date = new Date(`${val}T00:00:00.000Z`);
            return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(val);
        }, msg("birthdayCalendar"))
        .refine((val) => {
            const date = new Date(`${val}T00:00:00.000Z`);
            return date <= new Date();
        }, msg("birthdayFuture"))
        .refine((val) => {
            const date = new Date(`${val}T00:00:00.000Z`);
            const minDate = new Date();
            minDate.setFullYear(minDate.getFullYear() - 120);
            return date >= minDate;
        }, msg("birthdayTooOld"));

    const zodValidationOTPCode = zodSanitizeInput(lbl("otp"), locale)(
        z
            .string()
            .trim()
            .min(1, msg("required", { label: lbl("otp") }))
            .length(6, msg("otpLength"))
            .regex(/^\d+$/, msg("otpDigits"))
    );

    const zodValidationPhoneNumber = createLaoPhoneSchema(lbl("phoneNumber"));

    const zodValidationWhatsAppPhoneNumber = createLaoPhoneSchema(
        lbl("whatsAppPhoneNumber")
    );

    const zodValidationSearchQuery = zodSanitizeInput(lbl("searchQuery"), locale)(z.string());
    const zodValidationDeviceName = zodSanitizeInput(lbl("deviceName"), locale)(
        z.string().trim().min(1).max(120)
    ).optional();
    const zodValidationClientTimestamp = z.number().int().positive().optional();
    const zodValidationClientNonce = z.string().min(8).max(128).optional();
    const zodValidationDeviceSignature = z.string().min(16).max(512).optional();
    // "Remember me" on the sign-in and register forms. Left out = remembered (the long session).
    const zodValidationRememberMe = z.boolean().optional();
    const zodValidationPublicKey = z.string().min(32).max(2048);
    const zodValidationOptionalPublicKey = zodValidationPublicKey.optional();
    const zodValidationPublicKeyAlgorithm = z.literal("ECDSA_P256_SHA256");
    const zodValidationDefaultPublicKeyAlgorithm =
        zodValidationPublicKeyAlgorithm.default("ECDSA_P256_SHA256");
    const zodValidationOptionalPublicKeyAlgorithm =
        zodValidationPublicKeyAlgorithm.optional();

    const zodValidationFullName = createRequiredStringSchema(lbl("fullName"));
    const zodValidationFirstName = createRequiredStringSchema(lbl("firstName"));
    const zodValidationLastName = createRequiredStringSchema(lbl("lastName"));
    const zodValidationVillage = createRequiredStringSchema(lbl("village"));
    const zodValidationDistrict = createRequiredStringSchema(lbl("district"));
    const zodValidationProvince = createRequiredStringSchema(lbl("province"));

    return {
        zodValidationStr,
        zodValidationEmail,
        zodValidationPassword,
        zodValidationConfirmPassword,
        zodValidationSignInPassword,
        zodValidationCurrentPassword,
        zodValidationGender,
        zodRegistrationPassword,
        zodValidationBirthday,
        zodValidationOTPCode,
        zodValidationPhoneNumber,
        zodValidationWhatsAppPhoneNumber,
        zodValidationSearchQuery,
        zodValidationDeviceName,
        zodValidationClientTimestamp,
        zodValidationClientNonce,
        zodValidationDeviceSignature,
        zodValidationRememberMe,
        zodValidationPublicKey,
        zodValidationOptionalPublicKey,
        zodValidationDefaultPublicKeyAlgorithm,
        zodValidationOptionalPublicKeyAlgorithm,
        zodValidationFullName,
        zodValidationFirstName,
        zodValidationLastName,
        zodValidationVillage,
        zodValidationDistrict,
        zodValidationProvince,
    };
};

export type CommonValidation = ReturnType<typeof buildCommonValidation>;

const commonValidationCache = new Map<Locale, CommonValidation>();

/** Returns the common schemas for a locale. Built once per locale, then cached. */
export const getCommonValidation = (locale?: Locale): CommonValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = commonValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildCommonValidation(resolved);
        commonValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getCommonValidation("en" as Locale);

export const zodValidationStr = defaultSchemas.zodValidationStr;
export const zodValidationEmail = defaultSchemas.zodValidationEmail;
export const zodValidationPassword = defaultSchemas.zodValidationPassword;
export const zodValidationConfirmPassword = defaultSchemas.zodValidationConfirmPassword;
export const zodValidationSignInPassword = defaultSchemas.zodValidationSignInPassword;
export const zodValidationGender = defaultSchemas.zodValidationGender;
export const zodRegistrationPassword = defaultSchemas.zodRegistrationPassword;
export const zodValidationBirthday = defaultSchemas.zodValidationBirthday;
export const zodValidationOTPCode = defaultSchemas.zodValidationOTPCode;
export const zodValidationPhoneNumber = defaultSchemas.zodValidationPhoneNumber;
export const zodValidationWhatsAppPhoneNumber = defaultSchemas.zodValidationWhatsAppPhoneNumber;
export const zodValidationSearchQuery = defaultSchemas.zodValidationSearchQuery;
export const zodValidationDeviceName = defaultSchemas.zodValidationDeviceName;
export const zodValidationClientTimestamp = defaultSchemas.zodValidationClientTimestamp;
export const zodValidationClientNonce = defaultSchemas.zodValidationClientNonce;
export const zodValidationDeviceSignature = defaultSchemas.zodValidationDeviceSignature;
export const zodValidationRememberMe = defaultSchemas.zodValidationRememberMe;
export const zodValidationPublicKey = defaultSchemas.zodValidationPublicKey;
export const zodValidationOptionalPublicKey = defaultSchemas.zodValidationOptionalPublicKey;
export const zodValidationDefaultPublicKeyAlgorithm = defaultSchemas.zodValidationDefaultPublicKeyAlgorithm;
export const zodValidationOptionalPublicKeyAlgorithm = defaultSchemas.zodValidationOptionalPublicKeyAlgorithm;
export const zodValidationFullName = defaultSchemas.zodValidationFullName;
export const zodValidationFirstName = defaultSchemas.zodValidationFirstName;
export const zodValidationLastName = defaultSchemas.zodValidationLastName;
export const zodValidationVillage = defaultSchemas.zodValidationVillage;
export const zodValidationDistrict = defaultSchemas.zodValidationDistrict;
export const zodValidationProvince = defaultSchemas.zodValidationProvince;
