"use client"

import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/finance/finance-toast"
import { useTrashUndo } from "@/features/settings/trash"
import type {
  ZodValidationCreateTransaction,
  ZodValidationUpdateTransaction,
} from "@/server/packages/schema/finance"
import { COMMON_NS, TRANSACTIONS_PAGE_SIZE } from "../transactions.constants"
import type { TransactionFilters } from "../transactions.types"

export function useTransactions(filters: TransactionFilters, page: number) {
  const { t } = useT(COMMON_NS)
  const utils = trpc.useUtils()
  const runWithUndo = useTrashUndo()
  const onSuccess = () => utils.app.finance.invalidate()

  // Empty filter values are left out, so the server receives only real filters.
  const query = trpc.app.finance.transactions.list.useQuery(
    {
      page,
      limit: TRANSACTIONS_PAGE_SIZE,
      type: filters.type === "ALL" ? undefined : filters.type,
      accountId: filters.accountId || undefined,
      categoryId: filters.categoryId || undefined,
      from: filters.from || undefined,
      to: filters.to || undefined,
      search: filters.search.trim() || undefined,
    },
    { placeholderData: (previous) => previous }
  )
  const createMutation = trpc.app.finance.transactions.create.useMutation({ onSuccess })
  const updateMutation = trpc.app.finance.transactions.update.useMutation({ onSuccess })
  const deleteMutation = trpc.app.finance.transactions.delete.useMutation({ onSuccess })

  const fallback = t("saveError")

  return {
    items: query.data?.items ?? [],
    total: query.data?.total ?? 0,
    totals: query.data?.totals ?? { income: 0, expense: 0, net: 0 },
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    create: (input: ZodValidationCreateTransaction) => runWithToast(createMutation.mutateAsync(input), fallback),
    update: (input: ZodValidationUpdateTransaction) => runWithToast(updateMutation.mutateAsync(input), fallback),
    remove: (transactionId: string) => runWithUndo(deleteMutation.mutateAsync({ transactionId }), fallback),
  }
}
