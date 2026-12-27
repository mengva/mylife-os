import type { Route } from "next"

export const CONVERSATIONS_PATH = "/chat/conversations"

/** URL search param that holds the open conversation id: /chat/conversations?c=<id> */
export const CONVERSATION_QUERY_PARAM = "c"

/** Link that opens a conversation. */
export const conversationHref = (conversationId: string): Route =>
  `${CONVERSATIONS_PATH}?${CONVERSATION_QUERY_PARAM}=${conversationId}`

/** The conversation on screen, read from the page URL. */
export const getOpenConversationId = ({ pathname, search }: { pathname: string; search: string }): string | null =>
  pathname === CONVERSATIONS_PATH ? new URLSearchParams(search).get(CONVERSATION_QUERY_PARAM) : null
