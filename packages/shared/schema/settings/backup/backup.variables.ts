import type { Locale } from "../../../locale/common/common.locale.type";
import { getSettingsFields } from "../settings.variables";
import { BACKUP_SECTIONS } from "./backup.constants";

// ==========================================
// Build backup field schemas for a locale
// ==========================================

const buildBackupValidation = (locale: Locale) => {
    const f = getSettingsFields(locale);

    return {
        zodValidationBackupSection: f.enumOf(BACKUP_SECTIONS, f.lbl("backupSection")),
        invalidSectionMessage: f.msg("invalidOption", { label: f.lbl("backupSection") }),
        selectAtLeastOneMessage: f.msg("selectAtLeastOne", { label: f.lbl("backupSection") }),
    };
};

export type BackupFieldValidation = ReturnType<typeof buildBackupValidation>;

const backupValidationCache = new Map<Locale, BackupFieldValidation>();

/** Returns the backup field schemas for a locale. Built once per locale, then cached. */
export const getBackupFieldValidation = (locale?: Locale): BackupFieldValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = backupValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildBackupValidation(resolved);
        backupValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// Backward-compatible exports (English)
const defaultSchemas = getBackupFieldValidation("en");

export const zodValidationBackupSection = defaultSchemas.zodValidationBackupSection;
