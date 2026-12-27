"use client"

import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { useRefresh } from "@/lib/trpc/use-refresh"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { useTrashUndo } from "@/features/settings/trash"
import type {
  ZodValidationSetCategoryBudget,
  ZodValidationUpsertBudget,
} from "@workspace/shared/schema/finance"
import { COMMON_NS } from "../budgets.constants"
import type { BudgetPeriod } from "../budgets.types"

/** The budget of a month in one currency. */
export function useBudget(period: BudgetPeriod, currencyCode: string) {
  const { t } = useT(COMMON_NS)
  const runWithUndo = useTrashUndo()
  const { finance: onSuccess } = useRefresh()

  const query = trpc.app.finance.budgets.get.useQuery(
    { ...period, currencyCode },
    { placeholderData: (previous) => previous }
  )
  const upsertMutation = trpc.app.finance.budgets.upsert.useMutation({ onSuccess })
  const setCategoryMutation = trpc.app.finance.budgets.setCategoryBudget.useMutation({ onSuccess })
  const deleteCategoryMutation = trpc.app.finance.budgets.deleteCategoryBudget.useMutation({ onSuccess })

  const fallback = t("saveError")

  return {
    data: query.data,
    isLoading: query.isLoading,
    /** `data` is still the previous month or currency: show it, but do not edit it. */
    isStale: query.isPlaceholderData,
    isError: query.isError,
    refetch: query.refetch,
    upsert: (input: ZodValidationUpsertBudget) => runWithToast(upsertMutation.mutateAsync(input), fallback),
    setCategoryBudget: (input: ZodValidationSetCategoryBudget) =>
      runWithToast(setCategoryMutation.mutateAsync(input), fallback),
    deleteCategoryBudget: (categoryBudgetId: string) =>
      runWithUndo(deleteCategoryMutation.mutateAsync({ categoryBudgetId }), fallback),
  }
}
