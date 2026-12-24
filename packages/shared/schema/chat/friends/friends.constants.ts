// Plain values for chat friends validation (no Zod, no translated text).

/** Search is exact match on email or phone, so short queries are rejected. */
export const FRIEND_SEARCH_MIN_LENGTH = 3;
export const FRIEND_SEARCH_MAX_LENGTH = 120;

export const FRIEND_REQUEST_ACTIONS = ["ACCEPT", "DECLINE"] as const;
export type FriendRequestAction = (typeof FRIEND_REQUEST_ACTIONS)[number];

/** Most accepted requests that one call can mark as seen. */
export const MARK_ACCEPTANCES_MAX = 100;

/** Same values as the Prisma `FriendshipStatus` enum. */
export const FRIENDSHIP_STATUSES = ["PENDING", "ACCEPTED", "DECLINED"] as const;
export type FriendshipStatus = (typeof FRIENDSHIP_STATUSES)[number];

/** How a searched user relates to the caller (computed by the backend). */
export const FRIEND_RELATIONS = ["NONE", "FRIEND", "REQUEST_SENT", "REQUEST_RECEIVED", "BLOCKED"] as const;
export type FriendRelation = (typeof FRIEND_RELATIONS)[number];
