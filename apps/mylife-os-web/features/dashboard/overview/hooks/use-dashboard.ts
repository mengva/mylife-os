"use client"

import trpc from "@/lib/trpc/client"
import type { DashboardPeriod } from "../overview.types"

/** Dashboard summary for a period. The browser's timezone picks the user's calendar day for activities. */
export function useDashboard(period: DashboardPeriod) {
  const query = trpc.app.dashboard.summary.useQuery(
    { ...period, timezoneOffset: new Date().getTimezoneOffset() },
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
