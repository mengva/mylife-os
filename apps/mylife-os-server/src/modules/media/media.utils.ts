import { TRPCError } from "@trpc/server";
import type { MyContext } from "@/server/server/trpc/trpc.context";
import { AppError } from "@/server/utils/util.errors";
import { tRPCErrorHelper } from "@/server/utils/util.handleTRPCError";
import type { ErrorCode } from "@/server/utils/util.variable";
import { getMediaMessage, type MediaMessageKey } from "@/server/locales/media/locale.media";
import type { Locale } from "@workspace/shared/locale/common";
import {
    MEDIA_IMAGE_FORMATS,
    MEDIA_IMAGE_MAX_BYTES,
    type MediaKind,
    type MediaPurpose,
} from "@workspace/shared/schema/media";
import type { StorageResourceType } from "./media.storage";

/** Who is calling and in which language. */
export interface MediaActor {
    userId: string;
    locale: Locale;
}

export const toMediaActor = (ctx: MyContext): MediaActor => ({ userId: ctx.userInfo.userId, locale: ctx.locale });

/** Throws a localized AppError (mapped to a TRPCError by `runMedia` or the feature's runner). */
export const mediaError = (actor: MediaActor, key: MediaMessageKey, code: ErrorCode): never => {
    throw new AppError(getMediaMessage(actor.locale, key), code);
};

/** Same contract as runMusic: AppError keeps its code and message, anything else is logged and hidden. */
export const runMedia = async <T>(actor: MediaActor, handler: () => Promise<T>): Promise<T> => {
    try {
        return await handler();
    } catch (error) {
        if (error instanceof TRPCError || error instanceof AppError) {
            return tRPCErrorHelper.tRPCError(error);
        }
        console.error("[media]", error);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: getMediaMessage(actor.locale, "serverError"), cause: error });
    }
};

/** Server rules of each upload purpose. */
export interface MediaPurposeRule {
    kind: MediaKind;
    resourceType: StorageResourceType;
    /** Sub-folder under CLOUDINARY_FOLDER. */
    folder: string;
    formats: readonly string[];
    maxBytes: number;
    isPrivate: boolean;
}

export const MEDIA_PURPOSE_RULES: Record<MediaPurpose, MediaPurposeRule> = {
    SONG_COVER: {
        kind: "IMAGE",
        resourceType: "image",
        folder: "song-covers",
        formats: MEDIA_IMAGE_FORMATS,
        maxBytes: MEDIA_IMAGE_MAX_BYTES,
        isPrivate: false,
    },
    // Public like the cover: chat shows it to friends. The key is a random UUID, not guessable.
    PROFILE_AVATAR: {
        kind: "IMAGE",
        resourceType: "image",
        folder: "avatars",
        formats: MEDIA_IMAGE_FORMATS,
        maxBytes: MEDIA_IMAGE_MAX_BYTES,
        isPrivate: false,
    },
};

/** Storage keys of a purpose and user start with this: "<base>/<folder>/<userId>/". */
export const purposePrefix = (baseFolder: string, rule: MediaPurposeRule, userId: string) =>
    `${baseFolder}/${rule.folder}/${userId}/`;

/** An upload not confirmed within this time is removed. */
export const PENDING_UPLOAD_TTL_MS = 24 * 60 * 60 * 1000;
/** A file no longer used stays in storage this long (the same as the trash), then is removed. */
export const DELETED_MEDIA_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
/** Uploads one user may start per hour. */
export const MAX_PENDING_UPLOADS_PER_HOUR = 30;
