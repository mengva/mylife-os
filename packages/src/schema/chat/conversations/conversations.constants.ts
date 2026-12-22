// Plain values for chat conversations validation and real-time events (no Zod, no translated text).

export const MESSAGE_CONTENT_MAX_LENGTH = 4000;

/** Client-generated id that makes a retried send idempotent. */
export const CLIENT_MESSAGE_ID_MAX_LENGTH = 64;
export const CLIENT_MESSAGE_ID_REGEX = /^[A-Za-z0-9_-]+$/;

export const MESSAGES_PAGE_SIZE_MIN = 1;
export const MESSAGES_PAGE_SIZE_MAX = 100;
export const MESSAGES_PAGE_SIZE_DEFAULT = 30;

/** Same values as the Prisma enums. */
export const CONVERSATION_TYPES = ["DIRECT", "GROUP"] as const;
export type ConversationType = (typeof CONVERSATION_TYPES)[number];

export const MESSAGE_TYPES = ["TEXT", "IMAGE", "FILE", "AUDIO", "SYSTEM"] as const;
export type MessageType = (typeof MESSAGE_TYPES)[number];

/** WebSocket events sent by the server. */
export const CHAT_SERVER_EVENTS = {
    MESSAGE_NEW: "chat.message.new",
    MESSAGE_DELETED: "chat.message.deleted",
    MESSAGE_READ: "chat.message.read",
    TYPING: "chat.typing",
    PRESENCE: "chat.presence",
    FRIENDS_CHANGED: "chat.friends.changed",
} as const;
export type ChatServerEvent = (typeof CHAT_SERVER_EVENTS)[keyof typeof CHAT_SERVER_EVENTS];

/** WebSocket messages a client may send (validated with zodValidationChatTyping). */
export const CHAT_CLIENT_EVENTS = {
    TYPING: "chat.typing",
} as const;

/** A "typing" indicator disappears after this long without a new typing event. */
export const CHAT_TYPING_TIMEOUT_MS = 5_000;
