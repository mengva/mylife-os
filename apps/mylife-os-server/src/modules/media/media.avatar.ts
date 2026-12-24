import { MediaStorage } from "./media.storage";

/** Avatar sizes in px (squares, cropped by storage around the face or subject). */
export const PROFILE_AVATAR_SIZE = 256;
export const CHAT_AVATAR_SIZE = 128;
export const CONTACT_AVATAR_SIZE = 192;

/** The avatar field of a row with a photo (user_profiles, contacts, conversations), as selected. */
export interface AvatarSource {
    avatarAsset?: { storageKey: string } | null;
}

/** The avatar URL to show: the uploaded image (sized), or null. */
export const toAvatarUrl = (profile: AvatarSource | null | undefined, size: number): string | null =>
    profile?.avatarAsset ? MediaStorage.imageUrl(profile.avatarAsset.storageKey, size) : null;
