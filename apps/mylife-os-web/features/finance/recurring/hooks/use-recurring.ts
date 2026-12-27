"use client"

import { keepPreviousData } from "@tanstack/react-query"
import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/finance/finance-toast"
import { useTrashUndo } from "@/features/settings/trash"
import type {
  ZodValidationCreateRecurring,
  ZodValidationRecordRecurring,
  ZodValidationRecordRecurringAgain,
  ZodValidationSkipRecurring,
  ZodValidationUpdateRecurring,
} from "@workspace/shared/schema/finance"
import { COMMON_NS, HISTORY_PAGE_SIZE } from "../recurring.constants"

export function useRecurring() {
  const { t } = useT(COMMON_NS)
  const utils = trpc.useUtils()
  const runWithUndo = useTrashUndo()
  // Recording creates a transaction, and the dashboard lists what is due.
  const onSuccess = () => Promise.all([utils.app.finance.invalidate(), utils.app.dashboard.invalidate()])
  // Refused because the date was handled in another tab: show the next one.
  const onError = () => utils.app.finance.recurring.invalidate()

  const query = trpc.app.finance.recurring.list.useQuery({})
  const createMutation = trpc.app.finance.recurring.create.useMutation({ onSuccess })
  const updateMutation = trpc.app.finance.recurring.update.useMutation({ onSuccess, onError })
  const deleteMutation = trpc.app.finance.recurring.delete.useMutation({ onSuccess })
  const recordMutation = trpc.app.finance.recurring.record.useMutation({ onSuccess, onError })
  const skipMutation = trpc.app.finance.recurring.skip.useMutation({ onSuccess, onError })
  const recordAgainMutation = trpc.app.finance.recurring.recordAgain.useMutation({ onSuccess, onError })

  const fallback = t("saveError")

  return {
    items: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    /** While a date is being skipped, or an item paused or resumed. */
    isBusy: skipMutation.isPending || updateMutation.isPending,
    create: (input: ZodValidationCreateRecurring) => runWithToast(createMutation.mutateAsync(input), fallback),
    update: (input: ZodValidationUpdateRecurring) => runWithToast(updateMutation.mutateAsync(input), fallback),
    remove: (recurringExpenseId: string) => runWithUndo(deleteMutation.mutateAsync({ recurringExpenseId }), fallback),
    record: (input: ZodValidationRecordRecurring) => runWithToast(recordMutation.mutateAsync(input), fallback),
    skip: (input: ZodValidationSkipRecurring) => runWithToast(skipMutation.mutateAsync(input), fallback),
    recordAgain: (input: ZodValidationRecordRecurringAgain) => runWithToast(recordAgainMutation.mutateAsync(input), fallback),
  }
}

/** One page of the handled due dates of an item (loaded only while the history dialog is open). */
export function useRecurringHistory(recurringExpenseId: string, page: number) {
  const query = trpc.app.finance.recurring.history.useQuery(
    { recurringExpenseId, page, limit: HISTORY_PAGE_SIZE },
    { placeholderData: keepPreviousData }
  )
  return {
    logs: query.data?.items ?? [],
    pages: Math.max(1, Math.ceil((query.data?.total ?? 0) / HISTORY_PAGE_SIZE)),
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  }
}
