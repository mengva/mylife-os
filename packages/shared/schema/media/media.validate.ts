import { z } from "zod";
import type { Locale } from "../../locale/common/common.locale.type";
import { getUuidValidation } from "../common/common.variables";
import { visualKindOf } from "./media.constants";
import { getMediaFieldValidation } from "./media.variables";

export const getMediaValidation = (locale?: Locale) => {
    const {
        zodValidationMediaPurpose,
        zodValidationMediaFileName,
        zodValidationMediaImageMimeType,
        zodValidationMediaFileSize,
        zodValidationMediaImageSize,
        zodValidationMediaReceiptSize,
        zodValidationMediaChatMimeType,
        zodValidationMediaChatImageSize,
        zodValidationMediaVideoSize,
        zodValidationMediaVisualKind,
        zodValidationMediaLibraryPageSize,
    } = getMediaFieldValidation(locale);
    const { zodValidationUuid } = getUuidValidation(locale);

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
        /** Asks for a signed upload of a photo or video for a chat; the message that uses it confirms it. */
        zodValidationCreateChatUpload: z.object({
            fileName: zodValidationMediaFileName,
            mimeType: zodValidationMediaChatMimeType,
            sizeBytes: zodValidationMediaFileSize,
        }).superRefine((data, ctx) => {
            const size = visualKindOf(data.mimeType) === "VIDEO" ? zodValidationMediaVideoSize : zodValidationMediaChatImageSize;
            for (const issue of size.safeParse(data.sizeBytes).error?.issues ?? []) ctx.addIssue({ ...issue, path: ["sizeBytes"] });
        }),
        /** The user's own photos and videos, newest first; `cursor` is the id of the last one loaded. */
        zodValidationListLibrary: z.object({
            kind: zodValidationMediaVisualKind.optional(),
            cursor: zodValidationUuid.optional(),
            limit: zodValidationMediaLibraryPageSize,
        }),
    };
};

const defaults = getMediaValidation("en");

export const zodValidationCreateImageUpload = defaults.zodValidationCreateImageUpload;
export const zodValidationCreateChatUpload = defaults.zodValidationCreateChatUpload;
export const zodValidationListLibrary = defaults.zodValidationListLibrary;

export type ZodValidationCreateImageUpload = z.infer<typeof zodValidationCreateImageUpload>;
export type ZodValidationCreateChatUpload = z.infer<typeof zodValidationCreateChatUpload>;
export type ZodValidationListLibrary = z.infer<typeof zodValidationListLibrary>;
