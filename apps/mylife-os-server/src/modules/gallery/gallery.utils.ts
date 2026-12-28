import { TRPCError } from "@trpc/server";
import { getGalleryMessage, type GalleryMessageKey } from "@/server/locales/gallery/locale.gallery";
import type { MediaActor } from "@/server/modules/media/media.utils";
import { AppError } from "@/server/utils/util.errors";
import { tRPCErrorHelper } from "@/server/utils/util.handleTRPCError";
import type { ErrorCode } from "@/server/utils/util.variable";

/** Throws a localized AppError (mapped to a TRPCError by `runGallery`). */
export const galleryError = (actor: MediaActor, key: GalleryMessageKey, code: ErrorCode): never => {
    throw new AppError(getGalleryMessage(actor.locale, key), code);
};

/** Same contract as runMedia: AppError keeps its code and message, anything else is logged and hidden. */
export const runGallery = async <T>(actor: MediaActor, handler: () => Promise<T>): Promise<T> => {
    try {
        return await handler();
    } catch (error) {
        if (error instanceof TRPCError || error instanceof AppError) {
            return tRPCErrorHelper.tRPCError(error);
        }
        console.error("[gallery]", error);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: getGalleryMessage(actor.locale, "serverError"), cause: error });
    }
};

/** Successful mutation response (same shape as HandlerSuccess.success). */
export const gallerySuccess = <T>(actor: MediaActor, key: GalleryMessageKey, data: T) => ({
    success: true as const,
    message: getGalleryMessage(actor.locale, key),
    data,
});
