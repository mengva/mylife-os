import { z } from "zod";
import type { Locale } from "../../locale/common/common.locale.type";
import { getValidationMessage } from "../../locale/common/common.locale.sanitize";
import {
    UUID_LABEL_KEYS,
    getValidationLabel as getUuidValidationLabel,
    getValidationMessage as getUuidValidationMessage,
    type ValidationLabelKey as UuidValidationLabelKey,
} from "../../locale/common/common.locale.uuid";
import { USER_ROLES } from "../auth/auth.constants";
import {
    ALLOWED_FILE_SIGNATURES,
    ALLOWED_FILE_TYPES,
    FORBIDDEN_HTML_REGEX,
    FORBIDDEN_LINK_REGEX,
    MAX_TZ_OFFSET_MS,
} from "./common.constants";

// ==========================================
// HELPERS
// ==========================================

/** Refuses "<" and ">" but allows links, for text where people share them (chat messages). */
export const zodForbidHtml =
    (inputName: string, locale?: Locale) =>
        <T extends z.ZodType<string>>(schema: T) =>
            schema.refine((val) => !FORBIDDEN_HTML_REGEX.test(val), {
                message: getValidationMessage(locale, "noHtmlTags", { label: inputName }),
            });

/** Refuses "<", ">" and links. The default for text inputs. */
export const zodSanitizeInput =
    (inputName: string, locale?: Locale) =>
        <T extends z.ZodType<string>>(schema: T) =>
            zodForbidHtml(inputName, locale)(schema)
                .refine((val) => !FORBIDDEN_LINK_REGEX.test(val), {
                    message: getValidationMessage(locale, "noHtmlTags", { label: inputName }),
                });

/**
 * A list with a maximum. Use it for every list instead of `.max()`: Zod 3 checks every item before
 * the length, so one request with a huge list used about 500 MB of memory. Here a list that is too long
 * is refused with this one message, before anything looks at its items.
 */
export const zodLimitedList = <T extends z.ZodTypeAny, Min extends z.ArrayCardinality>(
    list: z.ZodArray<T, Min>,
    max: number,
    message: string
) =>
    z.preprocess((value, ctx) => {
        if (!Array.isArray(value) || value.length <= max) return value;
        // fatal: rules that come after this one do not run
        ctx.addIssue({ code: z.ZodIssueCode.too_big, type: "array", maximum: max, inclusive: true, message, fatal: true });
        return z.NEVER;
    }, list) as z.ZodType<z.output<typeof list>, z.ZodTypeDef, z.input<typeof list>>;

const decodeBase64PrefixToBytes = (
    base64Str: string,
    byteCount: number
): Uint8Array | null => {
    const cleanBase64 = base64Str.replace(/\s+/g, "");
    if (!cleanBase64) return null;

    if (typeof Buffer !== "undefined") {
        const buf = Buffer.from(cleanBase64.slice(0, 64), "base64");
        return new Uint8Array(buf.subarray(0, byteCount));
    }

    if (typeof atob === "function") {
        const binary = atob(cleanBase64.slice(0, 64));
        const len = Math.min(binary.length, byteCount);
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
    }

    return null;
};

const bytesToHex = (bytes: Uint8Array): string =>
    Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("")
        .toLowerCase();

export const isValidMagicBytes = (base64DataUri: string): boolean => {
    try {
        const base64Part = base64DataUri.includes(",")
            ? base64DataUri.split(",")[1]
            : base64DataUri;

        const bytes = base64Part ? decodeBase64PrefixToBytes(base64Part, 12) : null;
        if (!bytes || bytes.length < 3) return false;

        const hexHeader = bytesToHex(bytes);

        const matchedSignature = Object.entries(ALLOWED_FILE_SIGNATURES).find(
            ([signature]) => hexHeader.startsWith(signature.toLowerCase())
        );

        if (!matchedSignature) return false;

        const [, detectedType] = matchedSignature;

        // Extra check for RIFF containers: ensure bytes 8..11 spell "WEBP"
        if (detectedType === "image/webp") {
            if (bytes.length < 12) return false;
            const riffSubType = String.fromCharCode(
                bytes[8] as number,
                bytes[9] as number,
                bytes[10] as number,
                bytes[11] as number
            );
            return riffSubType === "WEBP";
        }

        return ALLOWED_FILE_TYPES.includes(detectedType);
    } catch {
        return false;
    }
};

// ==========================================
// DATE (past or today)
// ==========================================

export const buildPastOrTodayDateSchema = (messages: {
    required: string;
    invalidFormat: string;
    inFuture: string;
}) =>
    z.string()
        .trim()
        .min(1, messages.required)
        .regex(/^\d{4}-\d{2}-\d{2}$/, messages.invalidFormat)
        .refine((val) => {
            const date = new Date(`${val}T00:00:00.000Z`);
            return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(val);
        }, messages.invalidFormat)
        .refine((val) => {
            const date = new Date(`${val}T00:00:00.000Z`);
            return date.getTime() <= Date.now() + MAX_TZ_OFFSET_MS;
        }, messages.inFuture);

// ==========================================
// ENUMS
// ==========================================

export const zodValidationUserEnum = z.enum(USER_ROLES);

// ==========================================
// UUID
// ==========================================

type SchemaExportName<Key extends string> = `zodValidation${Capitalize<Key>}`;

export type UuidValidation = {
    [Key in SchemaExportName<UuidValidationLabelKey>]: z.ZodString;
};

const schemaName = (key: UuidValidationLabelKey): SchemaExportName<UuidValidationLabelKey> =>
    `zodValidation${key.charAt(0).toUpperCase()}${key.slice(1)}` as SchemaExportName<UuidValidationLabelKey>;

const buildUuidValidation = (locale: Locale): UuidValidation => {
    const schemas = Object.fromEntries(
        UUID_LABEL_KEYS.map((key) => {
            const label = getUuidValidationLabel(locale, key);
            const requiredMessage = getUuidValidationMessage(locale, "required", { label });
            const invalidMessage = getUuidValidationMessage(locale, "invalidUuid", { label });
            const schema = z.string().trim().min(1, requiredMessage).uuid(invalidMessage);

            return [schemaName(key), schema];
        })
    );

    return schemas as UuidValidation;
};

const uuidValidationCache = new Map<Locale, UuidValidation>();

/** Returns the Prisma UUID validators for a locale. Built once per locale, then cached. */
export const getUuidValidation = (locale?: Locale): UuidValidation => {
    const resolved = locale ?? "en";
    let schemas = uuidValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildUuidValidation(resolved);
        uuidValidationCache.set(resolved, schemas);
    }
    return schemas;
};

/** Backward-compatible access to the required generic UUID schema. */
export const getRequiredUuidValidation = (locale?: Locale) =>
    getUuidValidation(locale).zodValidationUuid;

const defaultUuidSchemas = getUuidValidation("en");

export const zodValidationUuid = defaultUuidSchemas.zodValidationUuid;

/**
 * UUID validation schemas exported for use across the codebase.
 *
 * Important notes:
 * - zodValidationAccountId: Use only for fields with @db.Uuid decorator.
 *   Account.accountId is a provider string, NOT a UUID - do NOT use zodValidationAccountId
 *   for Account.accountId validation. Use zodValidationAccountId for other models'
 *   UUID fields (e.g., FinanceAccount.id, Category.id, etc.).
 * - zodValidationDeviceVerificationId: Validates the DeviceVerification.id field
 *   (which has @db.Uuid). DeviceVerification.challengeId is a plain String field
 *   and should NOT be validated with UUID validator.
 * - All other zodValidation*Id schemas correspond to model fields with @db.Uuid.
 */
export const zodValidationAccountId = defaultUuidSchemas.zodValidationAccountId;
export const zodValidationActivityCategoryId = defaultUuidSchemas.zodValidationActivityCategoryId;
export const zodValidationActivityId = defaultUuidSchemas.zodValidationActivityId;
export const zodValidationAudioId = defaultUuidSchemas.zodValidationAudioId;
export const zodValidationAuditLogId = defaultUuidSchemas.zodValidationAuditLogId;
export const zodValidationCategoryBudgetId = defaultUuidSchemas.zodValidationCategoryBudgetId;
export const zodValidationCategoryId = defaultUuidSchemas.zodValidationCategoryId;
export const zodValidationContactId = defaultUuidSchemas.zodValidationContactId;
export const zodValidationDailyJournalId = defaultUuidSchemas.zodValidationDailyJournalId;
export const zodValidationDailyMoodId = defaultUuidSchemas.zodValidationDailyMoodId;
export const zodValidationDebtId = defaultUuidSchemas.zodValidationDebtId;
export const zodValidationDebtPaymentId = defaultUuidSchemas.zodValidationDebtPaymentId;
export const zodValidationDeviceId = defaultUuidSchemas.zodValidationDeviceId;
export const zodValidationDeviceVerificationId = defaultUuidSchemas.zodValidationDeviceVerificationId;
export const zodValidationFinanceAccountId = defaultUuidSchemas.zodValidationFinanceAccountId;
export const zodValidationFromAccountId = defaultUuidSchemas.zodValidationFromAccountId;
export const zodValidationGoalId = defaultUuidSchemas.zodValidationGoalId;
export const zodValidationGoalProgressLogId = defaultUuidSchemas.zodValidationGoalProgressLogId;
export const zodValidationHabitId = defaultUuidSchemas.zodValidationHabitId;
export const zodValidationHabitLogId = defaultUuidSchemas.zodValidationHabitLogId;
export const zodValidationJournalId = defaultUuidSchemas.zodValidationJournalId;
export const zodValidationLearningRecordId = defaultUuidSchemas.zodValidationLearningRecordId;
export const zodValidationListeningHistoryId = defaultUuidSchemas.zodValidationListeningHistoryId;
export const zodValidationMonthlyBudgetId = defaultUuidSchemas.zodValidationMonthlyBudgetId;
export const zodValidationPlaylistId = defaultUuidSchemas.zodValidationPlaylistId;
export const zodValidationPlaylistItemId = defaultUuidSchemas.zodValidationPlaylistItemId;
export const zodValidationRecurringExpenseId = defaultUuidSchemas.zodValidationRecurringExpenseId;
export const zodValidationRecurringExpenseLogId = defaultUuidSchemas.zodValidationRecurringExpenseLogId;
export const zodValidationSavingsContributionId = defaultUuidSchemas.zodValidationSavingsContributionId;
export const zodValidationSavingsGoalId = defaultUuidSchemas.zodValidationSavingsGoalId;
export const zodValidationSessionId = defaultUuidSchemas.zodValidationSessionId;
export const zodValidationSongAudioId = defaultUuidSchemas.zodValidationSongAudioId;
export const zodValidationSongFolderId = defaultUuidSchemas.zodValidationSongFolderId;
export const zodValidationSongId = defaultUuidSchemas.zodValidationSongId;
export const zodValidationSongVersionId = defaultUuidSchemas.zodValidationSongVersionId;
export const zodValidationMediaAssetId = defaultUuidSchemas.zodValidationMediaAssetId;
export const zodValidationToAccountId = defaultUuidSchemas.zodValidationToAccountId;
export const zodValidationTransactionAttachmentId = defaultUuidSchemas.zodValidationTransactionAttachmentId;
export const zodValidationTransactionId = defaultUuidSchemas.zodValidationTransactionId;
export const zodValidationTransferId = defaultUuidSchemas.zodValidationTransferId;
export const zodValidationTrashItemId = defaultUuidSchemas.zodValidationTrashItemId;
export const zodValidationUserId = defaultUuidSchemas.zodValidationUserId;
export const zodValidationUserProfileId = defaultUuidSchemas.zodValidationUserProfileId;
export const zodValidationUserSettingId = defaultUuidSchemas.zodValidationUserSettingId;
export const zodValidationVerificationId = defaultUuidSchemas.zodValidationVerificationId;
export const zodValidationVersionId = defaultUuidSchemas.zodValidationVersionId;
