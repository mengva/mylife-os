import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"

type CategoriesOutputs = inferRouterOutputs<AppRouter>["app"]["finance"]["categories"]

export type FinanceCategory = CategoriesOutputs["list"][number]
