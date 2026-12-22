import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"

// Types inferred from the tRPC router outputs (single source of truth: the backend).
type AccountsOutputs = inferRouterOutputs<AppRouter>["app"]["finance"]["accounts"]

export type FinanceAccount = AccountsOutputs["list"]["accounts"][number]
export type AccountsSummary = AccountsOutputs["list"]
export type Transfer = AccountsOutputs["listTransfers"]["items"][number]
