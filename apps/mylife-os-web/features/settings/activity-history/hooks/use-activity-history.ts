"use client"

import { keepPreviousData } from "@tanstack/react-query"
import trpc from "@/lib/trpc/client"
import { PAGE_SIZE, SEARCH_DEBOUNCE_MS } from "../activity-history.constants"
import type { ActivityHistoryFilters } from "../activity-history.types"
import { dayBoundaryToIso, isRangeInvalid } from "../activity-history.utils"
import { useDebouncedValue } from "@/hooks/use-debounced-value"

/** One page of the user's audit entries, filtered on the server. */
export function useActivityHistory(filters: ActivityHistoryFilters, page: number) {
  const search = useDebouncedValue(filters.search.trim(), SEARCH_DEBOUNCE_MS)
  const rangeInvalid = isRangeInvalid(filters)

  const query = trpc.app.settings.activityHistory.list.useQuery(
    {
      page,
      limit: PAGE_SIZE,
      search: search || undefined,
      action: filters.action || undefined,
      entity: filters.entity || undefined,
      from: filters.from ? dayBoundaryToIso(filters.from, "start") : undefined,
      to: filters.to ? dayBoundaryToIso(filters.to, "end") : undefined,
    },
    { enabled: !rangeInvalid, placeholderData: keepPreviousData }
  )
  const entitiesQuery = trpc.app.settings.activityHistory.entities.useQuery()

  return {
    events: query.data?.result ?? [],
    meta: query.data?.meta,
    loading: query.isLoading && !rangeInvalid,
    fetching: query.isFetching,
    error: query.isError,
    refetch: query.refetch,
    rangeInvalid,
    entities: entitiesQuery.data ?? [],
  }
}

/** Full audit entry (old / new data), only fetched while the details dialog is open. */
export function useActivityHistoryDetail(id: string | null) {
  const query = trpc.app.settings.activityHistory.get.useQuery({ id: id ?? "" }, { enabled: id !== null })
  return { detail: query.data, loading: query.isLoading, error: query.isError }
}
