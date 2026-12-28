import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getMediaFieldValidation } from "../../media/media.variables";
import { getLibraryValidation } from "../library/library.variables";
import { getUploadValidationMessage } from "../../../locale/music";
import { getUploadValidation } from "./upload.variables";

export const getMusicUploadValidation = (locale?: Locale) => {
    const { zodValidationAudioTitle } = getUploadValidation(locale);
    const { zodValidationAudioKind, zodValidationLibraryPage, zodValidationListeningHistoryLimit } =
        getLibraryValidation(locale);
    const { zodValidationMediaAudioFileName, zodValidationMediaAudioSize } = getMediaFieldValidation(locale);
    const { zodValidationMediaAssetId, zodValidationSongId, zodValidationSongVersionId, zodValidationSongAudioId } =
        getUuidValidation(locale);

    return {
        /** Step 1: asks for a signed upload; the browser then sends the file straight to storage. */
        zodValidationCreateAudioUpload: z.object({
            fileName: zodValidationMediaAudioFileName,
            sizeBytes: zodValidationMediaAudioSize,
        }),
        /** Step 2: adds the uploaded file to a song, or to a new song when `songId` is left out. */
        zodValidationConfirmAudioUpload: z
            .object({
                assetId: zodValidationMediaAssetId,
                songId: zodValidationSongId.optional(),
                versionId: zodValidationSongVersionId.optional(),
                kind: zodValidationAudioKind,
                /** Empty = show the file name. Also the name of a new song. */
                title: zodValidationAudioTitle.optional(),
                isPrimary: z.boolean().default(false),
            })
            .refine((v) => v.songId !== undefined || v.versionId === undefined, {
                path: ["versionId"],
                message: getUploadValidationMessage(locale ?? "en", "versionNeedsSong"),
            }),
        zodValidationListUploads: z.object({
            page: zodValidationLibraryPage,
            limit: zodValidationListeningHistoryLimit,
        }),
        zodValidationSongAudioById: z.object({
            id: zodValidationSongAudioId,
        }),
    };
};

const defaults = getMusicUploadValidation("en");

export const zodValidationCreateAudioUpload = defaults.zodValidationCreateAudioUpload;
export const zodValidationConfirmAudioUpload = defaults.zodValidationConfirmAudioUpload;
export const zodValidationListUploads = defaults.zodValidationListUploads;
export const zodValidationSongAudioById = defaults.zodValidationSongAudioById;

export type ZodValidationCreateAudioUpload = z.infer<typeof zodValidationCreateAudioUpload>;
export type ZodValidationConfirmAudioUploadInput = z.input<typeof zodValidationConfirmAudioUpload>;
export type ZodValidationConfirmAudioUpload = z.output<typeof zodValidationConfirmAudioUpload>;
export type ZodValidationListUploads = z.output<typeof zodValidationListUploads>;
export type ZodValidationSongAudioById = z.infer<typeof zodValidationSongAudioById>;
