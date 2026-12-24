// Plain values for media uploads (no Zod, no translated text).
// Enum values mirror the Prisma enums in apps/mylife-os-server/prisma/schema.prisma.

export const MEDIA_KINDS = ["IMAGE", "AUDIO", "DOCUMENT"] as const;
export type MediaKind = (typeof MEDIA_KINDS)[number];

export const MEDIA_STATUSES = ["PENDING", "READY", "DELETED"] as const;
export type MediaStatus = (typeof MEDIA_STATUSES)[number];

/**
 * What an upload is for. Each purpose has its own rules (kind, formats, size, folder)
 * on the server, and the feature that uses the file checks the purpose again.
 */
export const MEDIA_PURPOSES = ["SONG_COVER", "PROFILE_AVATAR", "CONTACT_AVATAR"] as const;
export type MediaPurpose = (typeof MEDIA_PURPOSES)[number];

/** Image types an image upload accepts (checked again on the stored file). */
export const MEDIA_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type MediaImageMimeType = (typeof MEDIA_IMAGE_MIME_TYPES)[number];
/** Formats the storage reports for those types. */
export const MEDIA_IMAGE_FORMATS = ["jpg", "jpeg", "png", "webp"] as const;
/** Shown to users: "JPG, PNG, WebP". */
export const MEDIA_IMAGE_TYPES_LABEL = "JPG, PNG, WebP";

export const MEDIA_IMAGE_MAX_MB = 5;
export const MEDIA_IMAGE_MAX_BYTES = MEDIA_IMAGE_MAX_MB * 1024 * 1024;

export const MEDIA_FILE_NAME_MAX_LENGTH = 255;
