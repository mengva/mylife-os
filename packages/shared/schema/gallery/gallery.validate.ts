import { z } from "zod";
import type { Locale } from "../../locale/common/common.locale.type";
import { getUuidValidation } from "../common/common.variables";
import { getMediaValidation } from "../media/media.validate";
import { getGalleryFieldValidation } from "./gallery.variables";

export const getGalleryValidation = (locale?: Locale) => {
    const { zodValidationGalleryCaption, zodValidationGalleryTakenAt, nothingToChangeMessage } = getGalleryFieldValidation(locale);
    const { zodValidationGalleryItemId, zodValidationMediaAssetId } = getUuidValidation(locale);
    const { zodValidationCreateChatUpload, zodValidationListLibrary } = getMediaValidation(locale);

    return {
        /** Newest first; `cursor` is the id of the last one loaded. */
        zodValidationListGallery: zodValidationListLibrary.extend({ favoritesOnly: z.boolean().default(false) }),
        /** Asks for a signed upload; same types and sizes as a file of a chat. */
        zodValidationCreateGalleryUpload: zodValidationCreateChatUpload,
        /** Puts an uploaded file in the gallery. */
        zodValidationAddGalleryItem: z.object({
            assetId: zodValidationMediaAssetId,
            takenAt: zodValidationGalleryTakenAt.optional(),
        }),
        /** Only the fields that are sent change. */
        zodValidationUpdateGalleryItem: z
            .object({
                id: zodValidationGalleryItemId,
                caption: zodValidationGalleryCaption.optional(),
                takenAt: zodValidationGalleryTakenAt.optional(),
                isFavorite: z.boolean().optional(),
            })
            .strict()
            .refine(({ caption, takenAt, isFavorite }) => caption !== undefined || takenAt !== undefined || isFavorite !== undefined, {
                message: nothingToChangeMessage,
            }),
        zodValidationRemoveGalleryItem: z.object({ id: zodValidationGalleryItemId }),
    };
};

const defaults = getGalleryValidation("en");

export const zodValidationListGallery = defaults.zodValidationListGallery;
export const zodValidationCreateGalleryUpload = defaults.zodValidationCreateGalleryUpload;
export const zodValidationAddGalleryItem = defaults.zodValidationAddGalleryItem;
export const zodValidationUpdateGalleryItem = defaults.zodValidationUpdateGalleryItem;
export const zodValidationRemoveGalleryItem = defaults.zodValidationRemoveGalleryItem;

export type ZodValidationListGallery = z.infer<typeof zodValidationListGallery>;
export type ZodValidationCreateGalleryUpload = z.infer<typeof zodValidationCreateGalleryUpload>;
export type ZodValidationAddGalleryItem = z.infer<typeof zodValidationAddGalleryItem>;
export type ZodValidationUpdateGalleryItem = z.infer<typeof zodValidationUpdateGalleryItem>;
export type ZodValidationRemoveGalleryItem = z.infer<typeof zodValidationRemoveGalleryItem>;
