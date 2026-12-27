import type { Route } from "next"
import { FRIEND_TAB_QUERY_PARAM, FRIEND_TABS, type FriendTab } from "./friends.constants"

/** Link to a tab of the friends page. */
export const friendsTabHref = (tab: FriendTab): Route => `/chat/friends?${FRIEND_TAB_QUERY_PARAM}=${tab}`

/** The tab named in the URL, or the first one. */
export const toFriendTab = (value: string | null): FriendTab => FRIEND_TABS.find((tab) => tab === value) ?? FRIEND_TABS[0]

/**
 * Requests that were not in the previous list, so each one is announced once.
 * `previousIds` is null before the first load: requests that were already waiting are not new.
 */
export const findNewRequests = <T extends { friendshipId: string }>(
  previousIds: ReadonlySet<string> | null,
  incoming: readonly T[]
): T[] => (previousIds ? incoming.filter((request) => !previousIds.has(request.friendshipId)) : [])
