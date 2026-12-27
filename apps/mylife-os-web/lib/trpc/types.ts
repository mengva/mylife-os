import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"

export type { AppRouter }

/** What each API procedure answers, e.g. `RouterOutputs["app"]["finance"]["accounts"]["list"]`. */
export type RouterOutputs = inferRouterOutputs<AppRouter>
