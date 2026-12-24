import type { Locale } from "@workspace/shared/locale/common"
import { MESSAGES_PAGE_SIZE_DEFAULT } from "@workspace/shared/schema/chat"

// Translation namespace (file path under locales/<locale>/)
export const NS = "chat/conversations"

/** Messages per page. Also part of the infinite-query cache key, so keep it constant. */
export const MESSAGES_PAGE_SIZE = MESSAGES_PAGE_SIZE_DEFAULT

/** URL search param that holds the open conversation id: /chat/conversations?c=<id> */
export const CONVERSATION_QUERY_PARAM = "c"

/** "Typing" is sent again at most this often while the user keeps typing. */
export const TYPING_SEND_INTERVAL_MS = 3_000

/** Scroll distance from the bottom (px) under which new messages auto-scroll into view. */
export const AUTO_SCROLL_THRESHOLD_PX = 120

export const CHAT_DATE_LOCALE: Record<Locale, string> = { en: "en-US", lo: "lo-LA" }
