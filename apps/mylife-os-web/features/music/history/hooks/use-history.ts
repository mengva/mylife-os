"use client"

import { useT } from "next-i18next/client"
import { timezoneOffset } from "@/lib/dates/dates"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { HISTORY_PAGE_SIZE, NS } from "../history.constants"
import type { HistoryFilter } from "../history.types"

/** One page of listens and the summary of every listen that matches the same filter. */
export function useHistory({ range, status, search }: HistoryFilter, page: number) {
  const filter = {
    range,
    status,
    search: search.trim() || undefined,
    timezoneOffset: timezoneOffset(),
  }
  const list = trpc.app.music.history.list.useQuery(
    { ...filter, page, limit: HISTORY_PAGE_SIZE },
    { placeholderData: (previous) => previous },
  )
  const summary = trpc.app.music.history.summary.useQuery(filter, { placeholderData: (previous) => previous })

  return {
    entries: list.data?.items ?? [],
    total: list.data?.total ?? 0,
    isLoading: list.isLoading,
    isError: list.isError,
    refetch: () => {
      void list.refetch()
      void summary.refetch()
    },
    summary: summary.data,
  }
}

/** Remove one listen or all of them; each shows the server's localized message. */
export function useHistoryMutations() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  // The music library shows the same listens (its history tab and the "Plays" number).
  const onSuccess = () =>
    Promise.all([
      utils.app.music.history.invalidate(),
      utils.app.music.library.history.invalidate(),
      utils.app.music.library.stats.invalidate(),
    ])

  const removeMutation = trpc.app.music.history.remove.useMutation({ onSuccess })
  const clearMutation = trpc.app.music.history.clear.useMutation({ onSuccess })

  return {
    remove: async (id: string) => {
      await runWithToast(removeMutation.mutateAsync({ id }), t("error.remove"))
    },
    clear: async () => {
      await runWithToast(clearMutation.mutateAsync(), t("error.clear"))
    },
  }
}
