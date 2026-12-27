"use client"

import { timezoneOffset } from "@/lib/dates/dates"
import trpc from "@/lib/trpc/client"
import type { ReportPeriod } from "@workspace/shared/schema/reports"

/** The report for a period, with money in `currencyCode` or the currency of the user's preferences. */
export function useReport(period: ReportPeriod, currencyCode?: string) {
  const query = trpc.app.reports.summary.useQuery(
    { period, currencyCode, timezoneOffset: timezoneOffset() },
    { placeholderData: (previous) => previous }
  )
  return {
    report: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
  }
}
