import { z } from "zod";
import { getUploadValidationLabel, getUploadValidationMessage } from "../../../locale/music";
import type { Locale } from "../../../locale/common/common.locale.type";
import { zodSanitizeInput } from "../../common/common.variables";
import { UPLOAD_TITLE_MAX_LENGTH } from "./upload.constants";

// ==========================================
// Build audio upload field schemas for a locale
// ==========================================

const buildUploadValidation = (locale: Locale) => {
    const label = getUploadValidationLabel(locale, "audioTitle");

    /** Optional text: an empty string means "none". */
    const zodValidationAudioTitle = zodSanitizeInput(label, locale)(
        z.string()
            .trim()
            .max(UPLOAD_TITLE_MAX_LENGTH, getUploadValidationMessage(locale, "tooLong", { label, max: UPLOAD_TITLE_MAX_LENGTH }))
    );

    return { zodValidationAudioTitle };
};

export type UploadValidation = ReturnType<typeof buildUploadValidation>;

const uploadValidationCache = new Map<Locale, UploadValidation>();

/** Returns the audio upload field schemas for a locale. Built once per locale, then cached. */
export const getUploadValidation = (locale?: Locale): UploadValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = uploadValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildUploadValidation(resolved);
        uploadValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
export const zodValidationAudioTitle = getUploadValidation("en").zodValidationAudioTitle;
