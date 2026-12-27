// Public API of the chat friends feature.
export { default as FriendsPage } from "./components/friends-page"
export { useAcceptedRequestNotifications } from "./hooks/use-accepted-request-notifications"
export { useFriendRequestNotifications } from "./hooks/use-friend-request-notifications"
export { NS as FRIENDS_NS } from "./friends.constants"
export { friendsTabHref } from "./friends.utils"
export * from "./friends.types"
