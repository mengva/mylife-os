import { MediaStorage } from "./media.storage";

/** Avatar sizes in px (squares, cropped by storage around the face or subject). */
export const PROFILE_AVATAR_SIZE = 256;
export const CHAT_AVATAR_SIZE = 128;
export const CONTACT_AVATAR_SIZE = 192;
/** Receipts: a square for lists, and the whole image large enough to read. */
export const RECEIPT_THUMBNAIL_SIZE = 192;
export const RECEIPT_SIZE = 1600;
/** Photos in a chat: a square for the library, and the whole image. */
export const CHAT_THUMBNAIL_SIZE = 320;
export const CHAT_IMAGE_SIZE = 1600;

/** The avatar field of a row with a photo (user_profiles, contacts, conversations), as selected. */
export interface AvatarSource {
    avatarAsset?: { storageKey: string } | null;
}

/** The avatar URL to show: the uploaded image (sized), or null. */
export const toAvatarUrl = (profile: AvatarSource | null | undefined, size: number): string | null =>
    profile?.avatarAsset ? MediaStorage.imageUrl(profile.avatarAsset.storageKey, size) : null;
