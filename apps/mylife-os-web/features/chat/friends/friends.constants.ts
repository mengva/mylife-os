// Translation namespace (file path under locales/<locale>/)
export const NS = "chat/friends"

export const FRIEND_TABS = ["friends", "requests", "blocked"] as const
export type FriendTab = (typeof FRIEND_TABS)[number]

/** Friends page tab in the URL, e.g. /chat/friends?tab=requests */
export const FRIEND_TAB_QUERY_PARAM = "tab"
