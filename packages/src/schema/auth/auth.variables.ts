import { z } from "zod";
import {
    getValidationLabel,
    getValidationMessage,
    type ValidationLabelKey,
    type ValidationMessageKey,
} from "../../locales/schema/auth/auth.locale.validate";
import {
    FORBIDDEN_HTML_REGEX,
    FORBIDDEN_LINK_REGEX,
    zodSanitizeInput,
} from "../../schema/schema.variables";
import { Locale } from "../../../../apps/mylife-os-server/src/server/trpc/trpc.context";

export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 128;

const normalizeLaoMobile = (val: string): string => {
    const cleaned = val.replace(/[\s\-\(\)]/g, "");

    if (/^\+85620\d{8}$/.test(cleaned)) {
        return cleaned;
    }

    if (/^85620\d{8}$/.test(cleaned)) {
        return `+${cleaned}`;
    }

    if (/^020\d{8}$/.test(cleaned)) {
        return `+856${cleaned.slice(1)}`;
    }

    if (/^20\d{8}$/.test(cleaned)) {
        return `+856${cleaned}`;
    }

    if (/^\d{8}$/.test(cleaned)) {
        return `+85620${cleaned}`;
    }

    return cleaned;
};

const buildCommonValidation = (locale: Locale) => {
    const msg = (key: ValidationMessageKey, params?: Record<string, string | number>) =>
        getValidationMessage(locale, key, params);
    const lbl = (key: ValidationLabelKey) => getValidationLabel(locale, key);

    const createRequiredStringSchema = (label: string, minLength = 1) =>
        zodSanitizeInput(label)(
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
        let schema = z
            .string()
            .min(1, msg("required", { label }))
            .min(PASSWORD_MIN_LENGTH, msg("minLength", { label, min: PASSWORD_MIN_LENGTH }))
            .max(PASSWORD_MAX_LENGTH, msg("tooLong", { label }));

        if (requireStrong) {
            schema = schema
                .regex(/^(?=.*[a-z])/, msg("lowercase", { label }))
                .regex(/^(?=.*[A-Z])/, msg("uppercase", { label }))
                .regex(/^(?=.*\d)/, msg("number", { label }))
                .regex(/^(?=.*[@$!%*?&])/, msg("special", { label }));
        }

        return schema;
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

    const zodValidationEmail = zodSanitizeInput(lbl("email"))(
        z
            .string()
            .trim()
            .min(1, msg("required", { label: lbl("email") }))
            .email(msg("invalidEmail"))
    );


    const zodValidationChallengeId = z
        .string()
        .trim()
        .min(1, msg("required", { label: lbl("challengeId") }));

    const zodValidationDeviceId = z
        .string()
        .trim()
        .min(1, msg("required", { label: lbl("deviceId") }));

    const zodValidationPassword = createPasswordSchema(lbl("password"), {
        requireStrong: false,
    });

    const zodValidationConfirmPassword = createPasswordSchema(lbl("confirmPassword"), {
        requireStrong: false,
    });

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

    const zodValidationOTPCode = zodSanitizeInput(lbl("otp"))(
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

    const zodValidationSearchQuery = zodSanitizeInput(lbl("searchQuery"))(z.string());

    const zodValidationFullName = createRequiredStringSchema(lbl("fullName"));
    const zodValidationFirstName = createRequiredStringSchema(lbl("firstName"));
    const zodValidationLastName = createRequiredStringSchema(lbl("lastName"));
    const zodValidationVillage = createRequiredStringSchema(lbl("village"));
    const zodValidationDistrict = createRequiredStringSchema(lbl("district"));
    const zodValidationProvince = createRequiredStringSchema(lbl("province"));

    return {
        zodValidationStr,
        zodValidationEmail,
        zodValidationChallengeId,
        zodValidationDeviceId,
        zodValidationPassword,
        zodValidationConfirmPassword,
        zodValidationGender,
        zodRegistrationPassword,
        zodValidationBirthday,
        zodValidationOTPCode,
        zodValidationPhoneNumber,
        zodValidationWhatsAppPhoneNumber,
        zodValidationSearchQuery,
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
export const zodValidationChallengeId = defaultSchemas.zodValidationChallengeId;
export const zodValidationDeviceId = defaultSchemas.zodValidationDeviceId;
export const zodValidationPassword = defaultSchemas.zodValidationPassword;
export const zodValidationConfirmPassword = defaultSchemas.zodValidationConfirmPassword;
export const zodValidationGender = defaultSchemas.zodValidationGender;
export const zodRegistrationPassword = defaultSchemas.zodRegistrationPassword;
export const zodValidationBirthday = defaultSchemas.zodValidationBirthday;
export const zodValidationOTPCode = defaultSchemas.zodValidationOTPCode;
export const zodValidationPhoneNumber = defaultSchemas.zodValidationPhoneNumber;
export const zodValidationWhatsAppPhoneNumber = defaultSchemas.zodValidationWhatsAppPhoneNumber;
export const zodValidationSearchQuery = defaultSchemas.zodValidationSearchQuery;
export const zodValidationFullName = defaultSchemas.zodValidationFullName;
export const zodValidationFirstName = defaultSchemas.zodValidationFirstName;
export const zodValidationLastName = defaultSchemas.zodValidationLastName;
export const zodValidationVillage = defaultSchemas.zodValidationVillage;
export const zodValidationDistrict = defaultSchemas.zodValidationDistrict;
export const zodValidationProvince = defaultSchemas.zodValidationProvince;