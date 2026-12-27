"use client"

import { keepPreviousData } from "@tanstack/react-query"
import { useT } from "next-i18next/client"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import trpc from "@/lib/trpc/client"
import type { ZodValidationCreateAdminUser } from "@workspace/shared/schema/admin"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { NS, PAGE_SIZE, SEARCH_DEBOUNCE_MS } from "../users.constants"
import type { AdminUsersFilters, AssignableRole } from "../users.types"

/** One page of users, filtered on the server. Only runs when `enabled` (the role may read users). */
export function useAdminUsers(filters: AdminUsersFilters, page: number, enabled: boolean) {
  const search = useDebouncedValue(filters.search.trim(), SEARCH_DEBOUNCE_MS)

  const query = trpc.app.admin.users.list.useQuery(
    {
      page,
      limit: PAGE_SIZE,
      search: search || undefined,
      role: filters.role || undefined,
      status: filters.status || undefined,
    },
    { enabled, placeholderData: keepPreviousData, retry: false }
  )

  return {
    users: query.data?.result ?? [],
    meta: query.data?.meta,
    loading: query.isLoading && enabled,
    fetching: query.isFetching,
    error: query.isError,
    refetch: query.refetch,
  }
}

/** Account actions. Each shows the server's localized message; errors are re-thrown. */
export function useAdminUserActions() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const onSuccess = () => utils.app.admin.users.invalidate()

  const create = trpc.app.admin.users.create.useMutation({ onSuccess })
  const setStatus = trpc.app.admin.users.setStatus.useMutation({ onSuccess })
  const setRole = trpc.app.admin.users.setRole.useMutation({ onSuccess })
  const revokeSessions = trpc.app.admin.users.revokeSessions.useMutation({ onSuccess })

  const fallback = t("error.save")

  return {
    create: (values: ZodValidationCreateAdminUser) => runWithToast(create.mutateAsync(values), fallback),
    setStatus: (userId: string, isActive: boolean) =>
      runWithToast(setStatus.mutateAsync({ userId, isActive }), fallback),
    setRole: (userId: string, role: AssignableRole) => runWithToast(setRole.mutateAsync({ userId, role }), fallback),
    revokeSessions: (userId: string) => runWithToast(revokeSessions.mutateAsync({ userId }), fallback),
    isSaving: setStatus.isPending || setRole.isPending || revokeSessions.isPending,
  }
}
