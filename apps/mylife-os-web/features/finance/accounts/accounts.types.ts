import type { RouterOutputs } from "@/lib/trpc/types"

// Types inferred from the tRPC router outputs (single source of truth: the backend).
type AccountsOutputs = RouterOutputs["app"]["finance"]["accounts"]

export type FinanceAccount = AccountsOutputs["list"]["accounts"][number]
export type AccountsSummary = AccountsOutputs["list"]
export type Transfer = AccountsOutputs["listTransfers"]["items"][number]
