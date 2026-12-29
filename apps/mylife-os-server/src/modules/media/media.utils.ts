import { TRPCError } from "@trpc/server";
import type { MyContext } from "@/server/server/trpc/trpc.context";
import { AppError } from "@/server/utils/util.errors";
import { tRPCErrorHelper } from "@/server/utils/util.handleTRPCError";
import type { ErrorCode } from "@/server/utils/util.variable";
import { getMediaMessage, type MediaMessageKey } from "@/server/locales/media/locale.media";
import type { Locale } from "@workspace/shared/locale/common";
import { TRASH_RETENTION_DAYS } from "@workspace/shared/schema/settings";
import {
    MEDIA_AUDIO_FORMATS,
    MEDIA_AUDIO_MAX_BYTES,
    MEDIA_AUDIO_MIME_BY_FORMAT,
    MEDIA_CHAT_IMAGE_MAX_BYTES,
    MEDIA_IMAGE_FORMATS,
    MEDIA_IMAGE_MAX_BYTES,
    MEDIA_RECEIPT_MAX_BYTES,
    MEDIA_VIDEO_FORMATS,
    MEDIA_VIDEO_MAX_BYTES,
    type MediaKind,
    type MediaPurpose,
    type MediaVisualKind,
} from "@workspace/shared/schema/media";
import { toChatMediaUrl, toChatThumbnailUrl } from "./media.chatLink";
import type { StorageResourceType } from "./media.storage";
import type { LibraryItemDto, VisualFileDto } from "./media.type";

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
    // Only its owner sees a contact: read through GET /media/contacts/:assetId (media.contactPhotoLink).
    CONTACT_AVATAR: {
        kind: "IMAGE",
        resourceType: "image",
        folder: "contacts",
        formats: MEDIA_IMAGE_FORMATS,
        maxBytes: MEDIA_IMAGE_MAX_BYTES,
        isPrivate: true,
    },
    // Receipts show what someone bought: read through GET /media/receipts/:assetId (media.receiptLink).
    TRANSACTION_RECEIPT: {
        kind: "IMAGE",
        resourceType: "image",
        folder: "receipts",
        formats: MEDIA_IMAGE_FORMATS,
        maxBytes: MEDIA_RECEIPT_MAX_BYTES,
        isPrivate: true,
    },
    // Cloudinary keeps audio under "video". Played from its plain URL (toAudioStreamUrl), so not private.
    SONG_AUDIO: {
        kind: "AUDIO",
        resourceType: "video",
        folder: "song-audios",
        formats: MEDIA_AUDIO_FORMATS,
        maxBytes: MEDIA_AUDIO_MAX_BYTES,
        isPrivate: false,
    },
    // Only the people of the chat see them: read through GET /media/chat/:assetId (media.chatLink).
    CHAT_IMAGE: {
        kind: "IMAGE",
        resourceType: "image",
        folder: "chat-images",
        formats: MEDIA_IMAGE_FORMATS,
        maxBytes: MEDIA_CHAT_IMAGE_MAX_BYTES,
        isPrivate: true,
    },
    CHAT_VIDEO: {
        kind: "VIDEO",
        resourceType: "video",
        folder: "chat-videos",
        formats: MEDIA_VIDEO_FORMATS,
        maxBytes: MEDIA_VIDEO_MAX_BYTES,
        isPrivate: true,
    },
    // Read like the files of a chat: the same file can be sent in one.
    GALLERY_IMAGE: {
        kind: "IMAGE",
        resourceType: "image",
        folder: "gallery-images",
        formats: MEDIA_IMAGE_FORMATS,
        maxBytes: MEDIA_CHAT_IMAGE_MAX_BYTES,
        isPrivate: true,
    },
    GALLERY_VIDEO: {
        kind: "VIDEO",
        resourceType: "video",
        folder: "gallery-videos",
        formats: MEDIA_VIDEO_FORMATS,
        maxBytes: MEDIA_VIDEO_MAX_BYTES,
        isPrivate: true,
    },
};

/** Storage keys of a purpose and user start with this: "<base>/<folder>/<userId>/". */
export const purposePrefix = (baseFolder: string, rule: MediaPurposeRule, userId: string) =>
    `${baseFolder}/${rule.folder}/${userId}/`;

/** An upload not confirmed within this time is removed. */
export const PENDING_UPLOAD_TTL_MS = 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * A file no longer used stays in storage this long, then is removed. Longer than the trash
 * keeps items, so a file of anything in the trash is still there when it is restored.
 */
export const DELETED_MEDIA_RETENTION_MS = (TRASH_RETENTION_DAYS + 7) * DAY_MS;

/**
 * A READY file no row uses (its row went by cascade, e.g. a deleted conversation) is marked
 * DELETED once it has been unchanged this long. Linking happens in the same transaction as
 * marking READY, so this is only a margin.
 */
export const ORPHAN_GRACE_MS = 2 * DAY_MS;

/**
 * Kind and storage resource type of a file known only by its MIME type (file rows made before
 * media_assets). Same rules as the phase 3 migration: audio is stored under "video".
 */
export const legacyFileFacts = (mimeType: string): { kind: "IMAGE" | "AUDIO" | "DOCUMENT"; resourceType: StorageResourceType } => {
    if (mimeType.startsWith("image/")) return { kind: "IMAGE", resourceType: "image" };
    if (mimeType.startsWith("audio/") || mimeType.startsWith("video/")) return { kind: "AUDIO", resourceType: "video" };
    return { kind: "DOCUMENT", resourceType: "raw" };
};
/** The real type of each stored format. */
const DOWNLOAD_CONTENT_TYPES: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    mp4: "video/mp4",
    webm: "video/webm",
    mov: "video/quicktime",
    ...MEDIA_AUDIO_MIME_BY_FORMAT,
};

export const downloadContentType = (format: string | null): string => DOWNLOAD_CONTENT_TYPES[format ?? ""] ?? "application/octet-stream";

/**
 * Tells the browser to save the file under its own name. A header holds only plain letters: the first name
 * is for very old browsers, the second one (RFC 5987) keeps Lao, Thai and Chinese.
 */
export const attachmentHeader = (fileName: string): string => {
    const plain = fileName.replace(/[^\x20-\x7e]|["\\%]/g, "_");
    const encoded = encodeURIComponent(fileName).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
    return `attachment; filename="${plain}"; filename*=UTF-8''${encoded}`;
};

/** Uploads one user may start per hour. */
export const MAX_PENDING_UPLOADS_PER_HOUR = 30;

/** The columns of media_assets a viewer needs to see a photo or video. */
export const VISUAL_FILE_SELECT = {
    id: true,
    kind: true,
    fileName: true,
    sizeBytes: true,
    width: true,
    height: true,
    durationSeconds: true,
} as const;

export interface VisualFileRow {
    id: string;
    kind: MediaKind;
    fileName: string;
    sizeBytes: bigint;
    width: number | null;
    height: number | null;
    durationSeconds: number | null;
}

export const isVisualKind = (kind: MediaKind): kind is MediaVisualKind => kind === "IMAGE" || kind === "VIDEO";

/** The file with links for this viewer; null for a kind that is not shown. */
export const toVisualFileDto = (row: VisualFileRow, viewerId: string): VisualFileDto | null =>
    isVisualKind(row.kind)
        ? {
            assetId: row.id,
            kind: row.kind,
            url: toChatMediaUrl(viewerId, row.id),
            thumbnailUrl: row.kind === "IMAGE" ? toChatThumbnailUrl(viewerId, row.id) : null,
            fileName: row.fileName,
            sizeBytes: Number(row.sizeBytes),
            width: row.width,
            height: row.height,
            durationSeconds: row.durationSeconds,
        }
        : null;

/** The columns of gallery_items a list or one item needs. */
export const LIBRARY_SELECT = {
    id: true,
    caption: true,
    takenAt: true,
    isFavorite: true,
    asset: { select: VISUAL_FILE_SELECT },
} as const;

export interface LibraryRow {
    id: string;
    caption: string | null;
    takenAt: Date;
    isFavorite: boolean;
    asset: VisualFileRow;
}

export const toLibraryItemDto = ({ id, caption, takenAt, isFavorite, asset }: LibraryRow, viewerId: string): LibraryItemDto | null => {
    const file = toVisualFileDto(asset, viewerId);
    return file && { ...file, id, caption, takenAt: takenAt.toISOString(), isFavorite };
};
