import { z } from "zod";
import type { Locale } from "../../locale/common/common.locale.type";
import { getMediaFieldValidation } from "./media.variables";

export const getMediaValidation = (locale?: Locale) => {
    const {
        zodValidationMediaPurpose,
        zodValidationMediaFileName,
        zodValidationMediaImageMimeType,
        zodValidationMediaFileSize,
        zodValidationMediaImageSize,
        zodValidationMediaReceiptSize,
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
            sizeBytes: zodValidationMediaFileSize,
        }).superRefine((data, ctx) => {
            const size = data.purpose === "TRANSACTION_RECEIPT" ? zodValidationMediaReceiptSize : zodValidationMediaImageSize;
            for (const issue of size.safeParse(data.sizeBytes).error?.issues ?? []) ctx.addIssue({ ...issue, path: ["sizeBytes"] });
        }),
    };
};

const defaults = getMediaValidation("en");

export const zodValidationCreateImageUpload = defaults.zodValidationCreateImageUpload;

export type ZodValidationCreateImageUpload = z.infer<typeof zodValidationCreateImageUpload>;
