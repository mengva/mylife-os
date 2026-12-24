import { z } from "zod";
import { getVersionsValidationLabel, getVersionsValidationMessage } from "../../../locale/music";
import type { Locale } from "../../../locale/common/common.locale.type";
import { zodSanitizeInput } from "../../common/common.variables";
import { VERSION_NOTE_MAX_LENGTH } from "./versions.constants";

// ==========================================
// Build song version field schemas for a locale
// ==========================================

const buildVersionsValidation = (locale: Locale) => {
    const label = getVersionsValidationLabel(locale, "versionNote");

    /** Optional text: an empty string means "none". */
    const zodValidationVersionNote = zodSanitizeInput(label, locale)(
        z.string()
            .trim()
            .max(VERSION_NOTE_MAX_LENGTH, getVersionsValidationMessage(locale, "tooLong", { label, max: VERSION_NOTE_MAX_LENGTH }))
    );

    return { zodValidationVersionNote };
};

export type VersionsValidation = ReturnType<typeof buildVersionsValidation>;

const versionsValidationCache = new Map<Locale, VersionsValidation>();

/** Returns the song version field schemas for a locale. Built once per locale, then cached. */
export const getVersionsValidation = (locale?: Locale): VersionsValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = versionsValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildVersionsValidation(resolved);
        versionsValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
export const zodValidationVersionNote = getVersionsValidation("en").zodValidationVersionNote;
