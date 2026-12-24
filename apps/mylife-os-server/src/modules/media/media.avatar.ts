import { MediaStorage } from "./media.storage";

/** Avatar sizes in px (squares, cropped by storage around the face or subject). */
export const PROFILE_AVATAR_SIZE = 256;
export const CHAT_AVATAR_SIZE = 128;

/** The avatar fields of a user_profiles row, as profile and chat select them. */
export interface AvatarSource {
    /** Legacy free-text URL; nothing writes it any more. */
    avatar: string | null;
    avatarAsset?: { storageKey: string } | null;
}

/** The avatar URL to show: the uploaded image (sized), else the legacy URL, else null. */
export const toAvatarUrl = (profile: AvatarSource | null | undefined, size: number): string | null =>
    profile?.avatarAsset ? MediaStorage.imageUrl(profile.avatarAsset.storageKey, size) : (profile?.avatar ?? null);
