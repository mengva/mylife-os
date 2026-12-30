"use client"

import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { useRefresh } from "@/lib/trpc/use-refresh"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { useTrashUndo } from "@/features/settings/trash"
import type { ZodValidationCreateContact, ZodValidationUpdateContact } from "@workspace/shared/schema/finance"
import { COMMON_NS, CONTACTS_PAGE_SIZE } from "../contacts.constants"

export interface ContactFilters {
  search: string
  includeInactive: boolean
}

export function useContacts(filters: ContactFilters, page: number) {
  const { t } = useT(COMMON_NS)
  const runWithUndo = useTrashUndo()
  // Debts show the contact's name, and deleting a contact clears their link.
  const { finance: onSuccess } = useRefresh()

  const query = trpc.app.finance.contacts.list.useQuery(
    {
      search: filters.search.trim() || undefined,
      includeInactive: filters.includeInactive,
      page,
      limit: CONTACTS_PAGE_SIZE,
    },
    { placeholderData: (previous) => previous }
  )
  const createMutation = trpc.app.finance.contacts.create.useMutation({ onSuccess })
  const updateMutation = trpc.app.finance.contacts.update.useMutation({ onSuccess })
  const deleteMutation = trpc.app.finance.contacts.delete.useMutation({ onSuccess })

  const fallback = t("saveError")

  return {
    contacts: query.data?.items ?? [],
    total: query.data?.total ?? 0,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: () => void query.refetch({ cancelRefetch: false }),
    create: (input: ZodValidationCreateContact) => runWithToast(createMutation.mutateAsync(input), fallback),
    update: (input: ZodValidationUpdateContact) => runWithToast(updateMutation.mutateAsync(input), fallback),
    remove: (contactId: string) => runWithUndo(deleteMutation.mutateAsync({ contactId }), fallback),
  }
}
