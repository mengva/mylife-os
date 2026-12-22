"use client"

import trpc from "@/lib/trpc/client"

export function useFinanceOverview() {
  const query = trpc.app.finance.overview.summary.useQuery()
  return { data: query.data, isLoading: query.isLoading, isError: query.isError, refetch: query.refetch }
}
