import { MESSAGES_PAGE_SIZE_DEFAULT } from "@workspace/shared/schema/chat"

// Translation namespace (file path under locales/<locale>/)
export const NS = "chat/conversations"

/** Messages per page. Also part of the infinite-query cache key, so keep it constant. */
export const MESSAGES_PAGE_SIZE = MESSAGES_PAGE_SIZE_DEFAULT

/** "Typing" is sent again at most this often while the user keeps typing. */
export const TYPING_SEND_INTERVAL_MS = 3_000

/** Scroll distance from the bottom (px) under which new messages auto-scroll into view. */
export const AUTO_SCROLL_THRESHOLD_PX = 120

/** Messages are loaded again for new file links at most this often. */
export const LINK_REFRESH_INTERVAL_MS = 60_000
