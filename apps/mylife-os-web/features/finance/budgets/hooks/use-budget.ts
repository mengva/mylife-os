"use client"

import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/finance/finance-toast"
import { useTrashUndo } from "@/features/settings/trash"
import type {
  ZodValidationSetCategoryBudget,
  ZodValidationUpsertBudget,
} from "@/server/packages/schema/finance"
import { COMMON_NS } from "../budgets.constants"
import type { BudgetPeriod } from "../budgets.types"

export function useBudget(period: BudgetPeriod) {
  const { t } = useT(COMMON_NS)
  const utils = trpc.useUtils()
  const runWithUndo = useTrashUndo()
  const onSuccess = () => utils.app.finance.invalidate()

  const query = trpc.app.finance.budgets.get.useQuery(period, { placeholderData: (previous) => previous })
  const upsertMutation = trpc.app.finance.budgets.upsert.useMutation({ onSuccess })
  const setCategoryMutation = trpc.app.finance.budgets.setCategoryBudget.useMutation({ onSuccess })
  const deleteCategoryMutation = trpc.app.finance.budgets.deleteCategoryBudget.useMutation({ onSuccess })

  const fallback = t("saveError")

  return {
    data: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    upsert: (input: ZodValidationUpsertBudget) => runWithToast(upsertMutation.mutateAsync(input), fallback),
    setCategoryBudget: (input: ZodValidationSetCategoryBudget) =>
      runWithToast(setCategoryMutation.mutateAsync(input), fallback),
    deleteCategoryBudget: (categoryBudgetId: string) =>
      runWithUndo(deleteCategoryMutation.mutateAsync({ categoryBudgetId }), fallback),
  }
}
