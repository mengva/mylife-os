import type { RouterOutputs } from "@/lib/trpc/types"

type FriendsOutputs = RouterOutputs["app"]["chat"]["friends"]

export type FriendsOverview = FriendsOutputs["overview"]
export type Friend = FriendsOverview["friends"][number]
export type FriendRequest = FriendsOverview["incoming"][number]
export type FriendUser = Friend["user"]
export type FriendSearchResult = NonNullable<FriendsOutputs["search"]>
