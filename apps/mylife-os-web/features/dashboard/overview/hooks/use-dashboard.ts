"use client"

import trpc from "@/lib/trpc/client"
import type { DashboardPeriod } from "../overview.types"

/** Dashboard summary for a period, in `currencyCode` or the currency of the user's preferences. The browser's timezone picks the user's calendar day for activities. */
export function useDashboard(period: DashboardPeriod, currencyCode?: string) {
  const query = trpc.app.dashboard.summary.useQuery(
    { ...period, currencyCode, timezoneOffset: new Date().getTimezoneOffset() },
    { placeholderData: (previous) => previous },
  )
  return {
    summary: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
  }
}
