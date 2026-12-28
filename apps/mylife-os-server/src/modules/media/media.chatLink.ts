import { createPrivateLinks } from "./media.privateLink";

// Links to the photos and videos of chats and of the user's library (see media.privateLink).
export const { toUrl: toChatMediaUrl, isValid: isValidChatMediaLink } = createPrivateLinks("chat", "chat-media-link");

/** The same image as a small square. The size is not part of the signature: both show the same image. */
export const toChatThumbnailUrl = (userId: string, assetId: string, now?: number): string => `${toChatMediaUrl(userId, assetId, now)}&size=thumbnail`;
