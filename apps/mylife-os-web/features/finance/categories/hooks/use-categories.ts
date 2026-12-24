"use client"

import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/finance/finance-toast"
import { useTrashUndo } from "@/features/settings/trash"
import type {
  CategoryType,
  ZodValidationCreateCategory,
  ZodValidationUpdateCategory,
} from "@workspace/shared/schema/finance"
import { COMMON_NS } from "../categories.constants"

/** Categories of the signed-in user. Also used by transactions and budgets for their pickers. */
export function useCategories(filter: { type?: CategoryType; includeInactive?: boolean } = {}) {
  const { t } = useT(COMMON_NS)
  const utils = trpc.useUtils()
  const runWithUndo = useTrashUndo()
  const onSuccess = () => utils.app.finance.invalidate()

  const query = trpc.app.finance.categories.list.useQuery(filter)
  const createMutation = trpc.app.finance.categories.create.useMutation({ onSuccess })
  const updateMutation = trpc.app.finance.categories.update.useMutation({ onSuccess })
  const deleteMutation = trpc.app.finance.categories.delete.useMutation({ onSuccess })

  const fallback = t("saveError")

  return {
    categories: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    create: (input: ZodValidationCreateCategory) => runWithToast(createMutation.mutateAsync(input), fallback),
    update: (input: ZodValidationUpdateCategory) => runWithToast(updateMutation.mutateAsync(input), fallback),
    remove: (categoryId: string) => runWithUndo(deleteMutation.mutateAsync({ categoryId }), fallback),
  }
}
