import { z } from "zod";
import {
    getGalleryValidationLabel,
    getGalleryValidationMessage,
    type GalleryValidationLabelKey,
    type GalleryValidationMessageKey,
} from "../../locale/gallery";
import type { Locale } from "../../locale/common/common.locale.type";
import { zodSanitizeInput } from "../common/common.variables";
import { GALLERY_CAPTION_MAX_LENGTH, GALLERY_CLOCK_MARGIN_MS } from "./gallery.constants";

// ==========================================
// Build gallery field schemas for a locale
// ==========================================

const buildGalleryValidation = (locale: Locale) => {
    const msg = (key: GalleryValidationMessageKey, params?: Record<string, string | number>) =>
        getGalleryValidationMessage(locale, key, params);
    const lbl = (key: GalleryValidationLabelKey) => getGalleryValidationLabel(locale, key);

    /** "" or null: no caption. */
    const zodValidationGalleryCaption = zodSanitizeInput(lbl("caption"), locale)(
        z.string().trim().max(GALLERY_CAPTION_MAX_LENGTH, msg("tooLong", { label: lbl("caption"), max: GALLERY_CAPTION_MAX_LENGTH }))
    ).nullable();

    /** An ISO 8601 date-time (the client sends `Date.toISOString()`) that is not in the future. */
    const zodValidationGalleryTakenAt = z
        .string()
        .datetime({ offset: true, message: msg("invalidDateTime", { label: lbl("takenAt") }) })
        .refine((value) => !(new Date(value).getTime() > Date.now() + GALLERY_CLOCK_MARGIN_MS), {
            message: msg("inFuture", { label: lbl("takenAt") }),
        });

    return { zodValidationGalleryCaption, zodValidationGalleryTakenAt, nothingToChangeMessage: msg("nothingToChange") };
};

export type GalleryFieldValidation = ReturnType<typeof buildGalleryValidation>;

const galleryValidationCache = new Map<Locale, GalleryFieldValidation>();

/** Returns the gallery field schemas for a locale. Built once per locale, then cached. */
export const getGalleryFieldValidation = (locale?: Locale): GalleryFieldValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = galleryValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildGalleryValidation(resolved);
        galleryValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// Backward-compatible exports (English)
const defaultSchemas = getGalleryFieldValidation("en");

export const zodValidationGalleryCaption = defaultSchemas.zodValidationGalleryCaption;
export const zodValidationGalleryTakenAt = defaultSchemas.zodValidationGalleryTakenAt;
