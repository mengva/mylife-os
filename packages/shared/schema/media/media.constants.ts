// Plain values for media uploads (no Zod, no translated text).
// Enum values mirror the Prisma enums in apps/mylife-os-server/prisma/schema.prisma.

export const MEDIA_KINDS = ["IMAGE", "AUDIO", "DOCUMENT", "VIDEO"] as const;
export type MediaKind = (typeof MEDIA_KINDS)[number];

export const MEDIA_STATUSES = ["PENDING", "READY", "DELETED"] as const;
export type MediaStatus = (typeof MEDIA_STATUSES)[number];

/**
 * What an image upload is for. Each purpose has its own rules (kind, formats, size, folder)
 * on the server, and the feature that uses the file checks the purpose again.
 */
export const MEDIA_PURPOSES = ["SONG_COVER", "PROFILE_AVATAR", "CONTACT_AVATAR", "TRANSACTION_RECEIPT"] as const;
/** What an audio upload is for (not accepted by an image upload request). */
export const MEDIA_AUDIO_PURPOSES = ["SONG_AUDIO"] as const;
/** What a file sent in a chat is for: the server picks it by the type of the file. */
export const MEDIA_CHAT_PURPOSES = ["CHAT_IMAGE", "CHAT_VIDEO"] as const;
/** What a file added to the gallery is for: picked by the type of the file too. */
export const MEDIA_GALLERY_PURPOSES = ["GALLERY_IMAGE", "GALLERY_VIDEO"] as const;
export type MediaPurpose =
    | (typeof MEDIA_PURPOSES)[number]
    | (typeof MEDIA_AUDIO_PURPOSES)[number]
    | (typeof MEDIA_CHAT_PURPOSES)[number]
    | (typeof MEDIA_GALLERY_PURPOSES)[number];

/** Image types an image upload accepts (checked again on the stored file). */
export const MEDIA_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type MediaImageMimeType = (typeof MEDIA_IMAGE_MIME_TYPES)[number];
/** Formats the storage reports for those types. */
export const MEDIA_IMAGE_FORMATS = ["jpg", "jpeg", "png", "webp"] as const;
/** Shown to users: "JPG, PNG, WebP". */
export const MEDIA_IMAGE_TYPES_LABEL = "JPG, PNG, WebP";

export const MEDIA_IMAGE_MAX_MB = 5;
export const MEDIA_IMAGE_MAX_BYTES = MEDIA_IMAGE_MAX_MB * 1024 * 1024;

/** A receipt is often a photo straight from a phone, so it can be larger than other images. */
export const MEDIA_RECEIPT_MAX_MB = 10;
export const MEDIA_RECEIPT_MAX_BYTES = MEDIA_RECEIPT_MAX_MB * 1024 * 1024;

/**
 * Audio files an upload accepts, by extension. Browsers report different MIME types for the
 * same file, so the type comes from the name; storage checks the real format afterwards.
 */
export const MEDIA_AUDIO_MIME_BY_FORMAT = {
    mp3: "audio/mpeg",
    wav: "audio/wav",
    m4a: "audio/mp4",
    flac: "audio/flac",
    ogg: "audio/ogg",
} as const;
export type MediaAudioFormat = keyof typeof MEDIA_AUDIO_MIME_BY_FORMAT;
export const MEDIA_AUDIO_FORMATS = Object.keys(MEDIA_AUDIO_MIME_BY_FORMAT) as MediaAudioFormat[];
/** Shown to users: "MP3, WAV, M4A, FLAC, OGG". */
export const MEDIA_AUDIO_TYPES_LABEL = MEDIA_AUDIO_FORMATS.map((format) => format.toUpperCase()).join(", ");

/** "take 1.MP3" -> "audio/mpeg"; null when the extension is not an accepted audio format. */
export const audioMimeTypeOf = (fileName: string): string | null => {
    const extension = /\.([a-z0-9]+)$/i.exec(fileName.trim())?.[1]?.toLowerCase();
    const format = MEDIA_AUDIO_FORMATS.find((value) => value === extension);
    return format ? MEDIA_AUDIO_MIME_BY_FORMAT[format] : null;
};

export const MEDIA_AUDIO_MAX_MB = 50;
export const MEDIA_AUDIO_MAX_BYTES = MEDIA_AUDIO_MAX_MB * 1024 * 1024;

/** Kinds of files a message or the user's library can hold. */
export const MEDIA_VISUAL_KINDS = ["IMAGE", "VIDEO"] as const;
export type MediaVisualKind = (typeof MEDIA_VISUAL_KINDS)[number];

/** Video types a chat upload accepts (checked again on the stored file). */
export const MEDIA_VIDEO_MIME_TYPES = ["video/mp4", "video/webm", "video/quicktime"] as const;
export type MediaVideoMimeType = (typeof MEDIA_VIDEO_MIME_TYPES)[number];
/** Formats the storage reports for those types. */
export const MEDIA_VIDEO_FORMATS = ["mp4", "webm", "mov"] as const;
/** Shown to users: "MP4, WebM, MOV". */
export const MEDIA_VIDEO_TYPES_LABEL = "MP4, WebM, MOV";
export const MEDIA_VIDEO_MAX_MB = 50;
export const MEDIA_VIDEO_MAX_BYTES = MEDIA_VIDEO_MAX_MB * 1024 * 1024;

/** A chat photo often comes straight from a phone, like a receipt. */
export const MEDIA_CHAT_IMAGE_MAX_MB = 10;
export const MEDIA_CHAT_IMAGE_MAX_BYTES = MEDIA_CHAT_IMAGE_MAX_MB * 1024 * 1024;

export const MEDIA_CHAT_MIME_TYPES = [...MEDIA_IMAGE_MIME_TYPES, ...MEDIA_VIDEO_MIME_TYPES] as const;
export type MediaChatMimeType = (typeof MEDIA_CHAT_MIME_TYPES)[number];
export const visualKindOf = (mimeType: string): MediaVisualKind => (mimeType.startsWith("video/") ? "VIDEO" : "IMAGE");

export const MEDIA_LIBRARY_PAGE_SIZE_MAX = 60;
export const MEDIA_LIBRARY_PAGE_SIZE_DEFAULT = 24;

export const MEDIA_FILE_NAME_MAX_LENGTH = 255;
