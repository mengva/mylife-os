"use client"

import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { useRefresh } from "@/lib/trpc/use-refresh"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { useTrashUndo } from "@/features/settings/trash"
import type {
  ZodValidationAddSavingsContribution,
  ZodValidationCreateSavingsGoal,
  ZodValidationUpdateSavingsGoal,
} from "@workspace/shared/schema/finance"
import { COMMON_NS } from "../savings.constants"

export function useSavings() {
  const { t } = useT(COMMON_NS)
  const runWithUndo = useTrashUndo()
  // Contributions with an account create transactions, so balances and reports change too.
  const { finance: onSuccess } = useRefresh()

  const query = trpc.app.finance.savings.list.useQuery({ includeCompleted: true })
  const createMutation = trpc.app.finance.savings.create.useMutation({ onSuccess })
  const updateMutation = trpc.app.finance.savings.update.useMutation({ onSuccess })
  const deleteMutation = trpc.app.finance.savings.delete.useMutation({ onSuccess })
  const addContributionMutation = trpc.app.finance.savings.addContribution.useMutation({ onSuccess })
  const deleteContributionMutation = trpc.app.finance.savings.deleteContribution.useMutation({ onSuccess })

  const fallback = t("saveError")

  return {
    goals: query.data?.goals ?? [],
    totals: query.data?.totals ?? [],
    completedCount: query.data?.completedCount ?? 0,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    create: (input: ZodValidationCreateSavingsGoal) => runWithToast(createMutation.mutateAsync(input), fallback),
    update: (input: ZodValidationUpdateSavingsGoal) => runWithToast(updateMutation.mutateAsync(input), fallback),
    remove: (savingsGoalId: string) => runWithUndo(deleteMutation.mutateAsync({ savingsGoalId }), fallback),
    addContribution: (input: ZodValidationAddSavingsContribution) =>
      runWithToast(addContributionMutation.mutateAsync(input), fallback),
    removeContribution: (savingsContributionId: string) =>
      runWithUndo(deleteContributionMutation.mutateAsync({ savingsContributionId }), fallback),
  }
}

/** One goal with its contribution history (loaded only while the detail dialog is open). */
export function useSavingsGoalDetail(savingsGoalId: string | null) {
  const query = trpc.app.finance.savings.get.useQuery(
    { savingsGoalId: savingsGoalId ?? "" },
    { enabled: savingsGoalId !== null }
  )
  return { data: query.data, isLoading: query.isLoading }
}
