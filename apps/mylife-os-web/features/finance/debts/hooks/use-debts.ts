"use client"

import { useT } from "next-i18next/client"
import { timezoneOffset } from "@/lib/dates/dates"
import trpc from "@/lib/trpc/client"
import { useRefresh } from "@/lib/trpc/use-refresh"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { useTrashUndo } from "@/features/settings/trash"
import type {
  ZodValidationAddDebtPayment,
  ZodValidationCreateDebt,
  ZodValidationUpdateDebt,
} from "@workspace/shared/schema/finance"
import { COMMON_NS } from "../debts.constants"
import type { DebtDirectionFilter, DebtStatusFilter } from "../debts.types"

/** `contactId`: only the debts with this contact (null = all). */
export function useDebts(direction: DebtDirectionFilter, status: DebtStatusFilter, contactId: string | null = null) {
  const { t } = useT(COMMON_NS)
  const runWithUndo = useTrashUndo()
  // Payments create transactions, so balances and reports change too.
  const { finance: onSuccess } = useRefresh()

  const query = trpc.app.finance.debts.list.useQuery({
    direction: direction === "ALL" ? undefined : direction,
    status: status === "ALL" ? undefined : status,
    contactId: contactId ?? undefined,
    timezoneOffset: timezoneOffset(),
  })
  const createMutation = trpc.app.finance.debts.create.useMutation({ onSuccess })
  const updateMutation = trpc.app.finance.debts.update.useMutation({ onSuccess })
  const deleteMutation = trpc.app.finance.debts.delete.useMutation({ onSuccess })
  const addPaymentMutation = trpc.app.finance.debts.addPayment.useMutation({ onSuccess })
  const deletePaymentMutation = trpc.app.finance.debts.deletePayment.useMutation({ onSuccess })

  const fallback = t("saveError")

  return {
    debts: query.data?.items ?? [],
    totals: query.data?.totals ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: () => void query.refetch({ cancelRefetch: false }),
    create: (input: ZodValidationCreateDebt) => runWithToast(createMutation.mutateAsync(input), fallback),
    update: (input: ZodValidationUpdateDebt) => runWithToast(updateMutation.mutateAsync(input), fallback),
    remove: (debtId: string) => runWithUndo(deleteMutation.mutateAsync({ debtId }), fallback),
    addPayment: (input: ZodValidationAddDebtPayment) => runWithToast(addPaymentMutation.mutateAsync(input), fallback),
    removePayment: (debtPaymentId: string) => runWithUndo(deletePaymentMutation.mutateAsync({ debtPaymentId }), fallback),
  }
}

/** One debt with its payments (loaded only while the history dialog is open). */
export function useDebtDetail(debtId: string | null) {
  const query = trpc.app.finance.debts.get.useQuery(
    { debtId: debtId ?? "", timezoneOffset: timezoneOffset() },
    { enabled: debtId !== null }
  )
  return { data: query.data, isLoading: query.isLoading }
}
