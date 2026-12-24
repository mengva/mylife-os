import { z } from "zod";
import type { Locale } from "../../locale/common/common.locale.type";
import { getMediaFieldValidation } from "./media.variables";

export const getMediaValidation = (locale?: Locale) => {
    const {
        zodValidationMediaPurpose,
        zodValidationMediaFileName,
        zodValidationMediaImageMimeType,
        zodValidationMediaImageSize,
    } = getMediaFieldValidation(locale);

    return {
        /**
         * Asks for a signed image upload. Song audio has its own request schema
         * (schema/music/upload), because its size and type rules differ.
         */
        zodValidationCreateImageUpload: z.object({
            purpose: zodValidationMediaPurpose,
            fileName: zodValidationMediaFileName,
            mimeType: zodValidationMediaImageMimeType,
            sizeBytes: zodValidationMediaImageSize,
        }),
    };
};

const defaults = getMediaValidation("en");

export const zodValidationCreateImageUpload = defaults.zodValidationCreateImageUpload;

export type ZodValidationCreateImageUpload = z.infer<typeof zodValidationCreateImageUpload>;
