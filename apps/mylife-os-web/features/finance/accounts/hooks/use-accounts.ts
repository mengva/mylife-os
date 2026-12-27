"use client"

import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { useRefresh } from "@/lib/trpc/use-refresh"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { useTrashUndo } from "@/features/settings/trash"
import type {
  ZodValidationCreateAccount,
  ZodValidationCreateTransfer,
  ZodValidationUpdateAccount,
} from "@workspace/shared/schema/finance"
import { COMMON_NS, TRANSFERS_PAGE_SIZE } from "../accounts.constants"

export function useAccounts(includeInactive: boolean) {
  const { t } = useT(COMMON_NS)
  const runWithUndo = useTrashUndo()
  // Balances also change other finance pages, so refresh all of them.
  const { finance: onSuccess } = useRefresh()

  const query = trpc.app.finance.accounts.list.useQuery({ includeInactive })
  const createMutation = trpc.app.finance.accounts.create.useMutation({ onSuccess })
  const updateMutation = trpc.app.finance.accounts.update.useMutation({ onSuccess })
  const deleteMutation = trpc.app.finance.accounts.delete.useMutation({ onSuccess })

  const fallback = t("saveError")

  return {
    accounts: query.data?.accounts ?? [],
    totals: query.data?.totals ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    create: (input: ZodValidationCreateAccount) => runWithToast(createMutation.mutateAsync(input), fallback),
    update: (input: ZodValidationUpdateAccount) => runWithToast(updateMutation.mutateAsync(input), fallback),
    remove: (accountId: string) => runWithUndo(deleteMutation.mutateAsync({ accountId }), fallback),
  }
}

export function useTransfers(page: number) {
  const { t } = useT(COMMON_NS)
  const runWithUndo = useTrashUndo()
  const { finance: onSuccess } = useRefresh()

  const query = trpc.app.finance.accounts.listTransfers.useQuery({ page, limit: TRANSFERS_PAGE_SIZE })
  const createMutation = trpc.app.finance.accounts.createTransfer.useMutation({ onSuccess })
  const deleteMutation = trpc.app.finance.accounts.deleteTransfer.useMutation({ onSuccess })

  const fallback = t("saveError")

  return {
    transfers: query.data?.items ?? [],
    total: query.data?.total ?? 0,
    isLoading: query.isLoading,
    create: (input: ZodValidationCreateTransfer) => runWithToast(createMutation.mutateAsync(input), fallback),
    remove: (transferId: string) => runWithUndo(deleteMutation.mutateAsync({ transferId }), fallback),
  }
}
