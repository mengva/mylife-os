import { z } from "zod";
import {
    UUID_LABEL_KEYS,
    getValidationLabel,
    getValidationMessage,
    type ValidationLabelKey,
} from "../locale/schema/schema.uuid";
import { Locale } from "../locale/locale.type";

type SchemaExportName<Key extends string> = `zodValidation${Capitalize<Key>}`;

export type UuidValidation = {
    [Key in SchemaExportName<ValidationLabelKey>]: z.ZodString;
};

const schemaName = (key: ValidationLabelKey): SchemaExportName<ValidationLabelKey> =>
    `zodValidation${key.charAt(0).toUpperCase()}${key.slice(1)}` as SchemaExportName<ValidationLabelKey>;

const buildUuidValidation = (locale: Locale): UuidValidation => {
    const schemas = Object.fromEntries(
        UUID_LABEL_KEYS.map((key) => {
            const label = getValidationLabel(locale, key);
            const requiredMessage = getValidationMessage(locale, "required", { label });
            const invalidMessage = getValidationMessage(locale, "invalidUuid", { label });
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

const defaultSchemas = getUuidValidation("en");

export const zodValidationUuid = defaultSchemas.zodValidationUuid;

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
export const zodValidationAccountId = defaultSchemas.zodValidationAccountId;
export const zodValidationActivityCategoryId = defaultSchemas.zodValidationActivityCategoryId;
export const zodValidationActivityId = defaultSchemas.zodValidationActivityId;
export const zodValidationAudioId = defaultSchemas.zodValidationAudioId;
export const zodValidationAuditLogId = defaultSchemas.zodValidationAuditLogId;
export const zodValidationCategoryBudgetId = defaultSchemas.zodValidationCategoryBudgetId;
export const zodValidationCategoryId = defaultSchemas.zodValidationCategoryId;
export const zodValidationDailyJournalId = defaultSchemas.zodValidationDailyJournalId;
export const zodValidationDailyMoodId = defaultSchemas.zodValidationDailyMoodId;
export const zodValidationDebtId = defaultSchemas.zodValidationDebtId;
export const zodValidationDebtPaymentId = defaultSchemas.zodValidationDebtPaymentId;
export const zodValidationDeviceId = defaultSchemas.zodValidationDeviceId;
export const zodValidationDeviceVerificationId = defaultSchemas.zodValidationDeviceVerificationId;
export const zodValidationFinanceAccountId = defaultSchemas.zodValidationFinanceAccountId;
export const zodValidationFromAccountId = defaultSchemas.zodValidationFromAccountId;
export const zodValidationGoalId = defaultSchemas.zodValidationGoalId;
export const zodValidationGoalProgressLogId = defaultSchemas.zodValidationGoalProgressLogId;
export const zodValidationHabitId = defaultSchemas.zodValidationHabitId;
export const zodValidationHabitLogId = defaultSchemas.zodValidationHabitLogId;
export const zodValidationJournalId = defaultSchemas.zodValidationJournalId;
export const zodValidationLearningRecordId = defaultSchemas.zodValidationLearningRecordId;
export const zodValidationListeningHistoryId = defaultSchemas.zodValidationListeningHistoryId;
export const zodValidationMonthlyBudgetId = defaultSchemas.zodValidationMonthlyBudgetId;
export const zodValidationPlaylistId = defaultSchemas.zodValidationPlaylistId;
export const zodValidationPlaylistItemId = defaultSchemas.zodValidationPlaylistItemId;
export const zodValidationRecurringExpenseId = defaultSchemas.zodValidationRecurringExpenseId;
export const zodValidationRecurringExpenseLogId = defaultSchemas.zodValidationRecurringExpenseLogId;
export const zodValidationSavingsContributionId = defaultSchemas.zodValidationSavingsContributionId;
export const zodValidationSavingsGoalId = defaultSchemas.zodValidationSavingsGoalId;
export const zodValidationSessionId = defaultSchemas.zodValidationSessionId;
export const zodValidationSongAudioId = defaultSchemas.zodValidationSongAudioId;
export const zodValidationSongId = defaultSchemas.zodValidationSongId;
export const zodValidationSongVersionId = defaultSchemas.zodValidationSongVersionId;
export const zodValidationToAccountId = defaultSchemas.zodValidationToAccountId;
export const zodValidationTransactionId = defaultSchemas.zodValidationTransactionId;
export const zodValidationTransferId = defaultSchemas.zodValidationTransferId;
export const zodValidationUserId = defaultSchemas.zodValidationUserId;
export const zodValidationUserProfileId = defaultSchemas.zodValidationUserProfileId;
export const zodValidationUserSettingId = defaultSchemas.zodValidationUserSettingId;
export const zodValidationVerificationId = defaultSchemas.zodValidationVerificationId;
export const zodValidationVersionId = defaultSchemas.zodValidationVersionId;