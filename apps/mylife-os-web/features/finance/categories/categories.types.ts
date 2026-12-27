import type { RouterOutputs } from "@/lib/trpc/types"

type CategoriesOutputs = RouterOutputs["app"]["finance"]["categories"]

export type FinanceCategory = CategoriesOutputs["list"][number]
