"use client"

import { keepPreviousData } from "@tanstack/react-query"
import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { ALL, NS, PAGE_SIZE } from "../trash.constants"
import type { TrashEntityFilter } from "../trash.types"

/** One page of the user's trash, with restore / delete forever / empty. */
export function useTrash(entity: TrashEntityFilter, page: number) {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const query = trpc.app.settings.trash.list.useQuery(
    { page, limit: PAGE_SIZE, entity: entity === ALL ? undefined : entity },
    { placeholderData: keepPreviousData }
  )

  // A restore can bring back data shown anywhere (journal, balances, reports, dashboard).
  const restoreMutation = trpc.app.settings.trash.restore.useMutation({ onSuccess: () => utils.invalidate() })
  const refreshTrash = () => utils.app.settings.trash.invalidate()
  const deleteMutation = trpc.app.settings.trash.deleteForever.useMutation({ onSuccess: refreshTrash })
  const emptyMutation = trpc.app.settings.trash.empty.useMutation({ onSuccess: refreshTrash })

  const fallback = t("error.action")
  const total = query.data?.total ?? 0

  return {
    items: query.data?.items ?? [],
    total,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    loading: query.isLoading,
    fetching: query.isFetching,
    error: query.isError,
    busy: restoreMutation.isPending || deleteMutation.isPending || emptyMutation.isPending,
    restore: (id: string) => runWithToast(restoreMutation.mutateAsync({ id }), fallback),
    deleteForever: (id: string) => runWithToast(deleteMutation.mutateAsync({ id }), fallback),
    empty: () => runWithToast(emptyMutation.mutateAsync(), fallback),
  }
}
