import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"

export type FinanceOverview = inferRouterOutputs<AppRouter>["app"]["finance"]["overview"]["summary"]
