import { z } from "zod";
import {
    getMediaValidationLabel,
    getMediaValidationMessage,
    type MediaValidationLabelKey,
    type MediaValidationMessageKey,
} from "../../locale/media";
import type { Locale } from "../../locale/common/common.locale.type";
import {
    audioMimeTypeOf,
    MEDIA_AUDIO_MAX_BYTES,
    MEDIA_AUDIO_MAX_MB,
    MEDIA_AUDIO_TYPES_LABEL,
    MEDIA_FILE_NAME_MAX_LENGTH,
    MEDIA_IMAGE_MAX_BYTES,
    MEDIA_IMAGE_MAX_MB,
    MEDIA_IMAGE_MIME_TYPES,
    MEDIA_IMAGE_TYPES_LABEL,
    MEDIA_PURPOSES,
    MEDIA_RECEIPT_MAX_BYTES,
    MEDIA_RECEIPT_MAX_MB,
} from "./media.constants";

// ==========================================
// Build media field schemas for a locale
// ==========================================

const buildMediaValidation = (locale: Locale) => {
    const msg = (key: MediaValidationMessageKey, params?: Record<string, string | number>) =>
        getMediaValidationMessage(locale, key, params);
    const lbl = (key: MediaValidationLabelKey) => getMediaValidationLabel(locale, key);

    const zodValidationMediaPurpose = z.enum(MEDIA_PURPOSES, {
        errorMap: () => ({ message: msg("invalidOption", { label: lbl("purpose") }) }),
    });

    const hasControlCharacter = (value: string) => [...value].some((char) => char.charCodeAt(0) < 0x20);

    /** A plain file name: no folders, no "..", no control characters or angle brackets. */
    const zodValidationMediaFileName = z
        .string({ required_error: msg("required", { label: lbl("fileName") }) })
        .trim()
        .min(1, msg("required", { label: lbl("fileName") }))
        .max(MEDIA_FILE_NAME_MAX_LENGTH, msg("tooLong", { label: lbl("fileName"), max: MEDIA_FILE_NAME_MAX_LENGTH }))
        .refine((name) => !/[<>\\/]/.test(name) && !hasControlCharacter(name) && !name.includes(".."), {
            message: msg("fileNameInvalid", { label: lbl("fileName") }),
        });

    const zodValidationMediaImageMimeType = z.enum(MEDIA_IMAGE_MIME_TYPES, {
        errorMap: () => ({ message: msg("imageTypeInvalid", { types: MEDIA_IMAGE_TYPES_LABEL }) }),
    });

    /** The size of a file that is not empty; the largest size depends on what the file is for. */
    const zodValidationMediaFileSize = z
        .number({ invalid_type_error: msg("required", { label: lbl("fileSize") }) })
        .int(msg("required", { label: lbl("fileSize") }))
        .min(1, msg("fileEmpty"));
    const fileSize = (maxBytes: number, maxMb: number) =>
        zodValidationMediaFileSize.max(maxBytes, msg("fileTooLarge", { max: maxMb }));

    const zodValidationMediaImageSize = fileSize(MEDIA_IMAGE_MAX_BYTES, MEDIA_IMAGE_MAX_MB);
    const zodValidationMediaReceiptSize = fileSize(MEDIA_RECEIPT_MAX_BYTES, MEDIA_RECEIPT_MAX_MB);

    /** A file name with an accepted audio extension. */
    const zodValidationMediaAudioFileName = zodValidationMediaFileName.refine((name) => audioMimeTypeOf(name) !== null, {
        message: msg("audioTypeInvalid", { types: MEDIA_AUDIO_TYPES_LABEL }),
    });
    const zodValidationMediaAudioSize = fileSize(MEDIA_AUDIO_MAX_BYTES, MEDIA_AUDIO_MAX_MB);

    return {
        zodValidationMediaPurpose,
        zodValidationMediaFileName,
        zodValidationMediaImageMimeType,
        zodValidationMediaFileSize,
        zodValidationMediaImageSize,
        zodValidationMediaReceiptSize,
        zodValidationMediaAudioFileName,
        zodValidationMediaAudioSize,
    };
};

export type MediaValidation = ReturnType<typeof buildMediaValidation>;

const mediaValidationCache = new Map<Locale, MediaValidation>();

/** Returns the media field schemas for a locale. Built once per locale, then cached. */
export const getMediaFieldValidation = (locale?: Locale): MediaValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = mediaValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildMediaValidation(resolved);
        mediaValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getMediaFieldValidation("en");

export const zodValidationMediaPurpose = defaultSchemas.zodValidationMediaPurpose;
export const zodValidationMediaFileName = defaultSchemas.zodValidationMediaFileName;
export const zodValidationMediaImageMimeType = defaultSchemas.zodValidationMediaImageMimeType;
export const zodValidationMediaFileSize = defaultSchemas.zodValidationMediaFileSize;
export const zodValidationMediaImageSize = defaultSchemas.zodValidationMediaImageSize;
export const zodValidationMediaReceiptSize = defaultSchemas.zodValidationMediaReceiptSize;
export const zodValidationMediaAudioFileName = defaultSchemas.zodValidationMediaAudioFileName;
export const zodValidationMediaAudioSize = defaultSchemas.zodValidationMediaAudioSize;
