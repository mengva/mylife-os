import type { Locale } from "../../../locale/common/common.locale.type";
import { getSettingsFields } from "../settings.variables";
import { TRASH_ENTITIES } from "./trash.constants";

// ==========================================
// Build trash field schemas for a locale
// ==========================================

const buildTrashValidation = (locale: Locale) => {
    const f = getSettingsFields(locale);

    return {
        zodValidationTrashEntity: f.enumOf(TRASH_ENTITIES, f.lbl("trashEntity")),
    };
};

export type TrashFieldValidation = ReturnType<typeof buildTrashValidation>;

const trashValidationCache = new Map<Locale, TrashFieldValidation>();

/** Returns the trash field schemas for a locale. Built once per locale, then cached. */
export const getTrashFieldValidation = (locale?: Locale): TrashFieldValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = trashValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildTrashValidation(resolved);
        trashValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// Backward-compatible exports (English)
const defaultSchemas = getTrashFieldValidation("en");

export const zodValidationTrashEntity = defaultSchemas.zodValidationTrashEntity;
