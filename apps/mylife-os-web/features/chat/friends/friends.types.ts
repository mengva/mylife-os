import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"

type FriendsOutputs = inferRouterOutputs<AppRouter>["app"]["chat"]["friends"]

export type FriendsOverview = FriendsOutputs["overview"]
export type Friend = FriendsOverview["friends"][number]
export type FriendRequest = FriendsOverview["incoming"][number]
export type FriendUser = Friend["user"]
export type FriendSearchResult = NonNullable<FriendsOutputs["search"]>
