"use client"

import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/finance/finance-toast"
import { useTrashUndo } from "@/features/settings/trash"
import type {
  ZodValidationCreateAccount,
  ZodValidationCreateTransfer,
  ZodValidationUpdateAccount,
} from "@/server/packages/schema/finance"
import { COMMON_NS, TRANSFERS_PAGE_SIZE } from "../accounts.constants"

export function useAccounts(includeInactive: boolean) {
  const { t } = useT(COMMON_NS)
  const utils = trpc.useUtils()
  const runWithUndo = useTrashUndo()
  // Balances also change other finance pages, so refresh the whole finance cache.
  const onSuccess = () => utils.app.finance.invalidate()

  const query = trpc.app.finance.accounts.list.useQuery({ includeInactive })
  const createMutation = trpc.app.finance.accounts.create.useMutation({ onSuccess })
  const updateMutation = trpc.app.finance.accounts.update.useMutation({ onSuccess })
  const deleteMutation = trpc.app.finance.accounts.delete.useMutation({ onSuccess })

  const fallback = t("saveError")

  return {
    accounts: query.data?.accounts ?? [],
    totalBalance: query.data?.totalBalance ?? 0,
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
  const utils = trpc.useUtils()
  const runWithUndo = useTrashUndo()
  const onSuccess = () => utils.app.finance.invalidate()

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
