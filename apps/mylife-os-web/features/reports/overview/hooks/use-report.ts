"use client"

import trpc from "@/lib/trpc/client"
import type { ReportPeriod } from "@/server/packages/schema/reports"

export function useReport(period: ReportPeriod) {
  const query = trpc.app.reports.summary.useQuery({ period }, { placeholderData: (previous) => previous })
  return {
    report: query.data,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
  }
}
