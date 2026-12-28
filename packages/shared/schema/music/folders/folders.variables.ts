import { z } from "zod";
import {
    getFoldersValidationLabel,
    getFoldersValidationMessage,
    type FoldersValidationLabelKey,
    type FoldersValidationMessageKey,
} from "../../../locale/music";
import type { Locale } from "../../../locale/common/common.locale.type";
import { zodSanitizeInput } from "../../common/common.variables";
import { SONG_FOLDER_NAME_MAX_LENGTH } from "./folders.constants";

// ==========================================
// Build song folder field schemas for a locale
// ==========================================

const buildFoldersValidation = (locale: Locale) => {
    const msg = (key: FoldersValidationMessageKey, params?: Record<string, string | number>) =>
        getFoldersValidationMessage(locale, key, params);
    const lbl = (key: FoldersValidationLabelKey) => getFoldersValidationLabel(locale, key);

    const zodValidationSongFolderName = zodSanitizeInput(lbl("folderName"), locale)(
        z.string({ required_error: msg("required", { label: lbl("folderName") }) })
            .trim()
            .min(1, msg("required", { label: lbl("folderName") }))
            .max(SONG_FOLDER_NAME_MAX_LENGTH, msg("tooLong", { label: lbl("folderName"), max: SONG_FOLDER_NAME_MAX_LENGTH }))
    );

    return { zodValidationSongFolderName };
};

export type FoldersValidation = ReturnType<typeof buildFoldersValidation>;

const foldersValidationCache = new Map<Locale, FoldersValidation>();

/** Returns the song folder field schemas for a locale. Built once per locale, then cached. */
export const getFoldersValidation = (locale?: Locale): FoldersValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = foldersValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildFoldersValidation(resolved);
        foldersValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getFoldersValidation("en");

export const zodValidationSongFolderName = defaultSchemas.zodValidationSongFolderName;
