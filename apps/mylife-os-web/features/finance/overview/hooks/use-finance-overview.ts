"use client"

import { useState } from "react"
import { timezoneOffset } from "@/lib/dates/dates"
import trpc from "@/lib/trpc/client"

/** The overview in the chosen currency; the server starts with the one in the user's preferences. */
export function useFinanceOverview() {
  const [chosenCurrency, setCurrency] = useState<string>()
  const query = trpc.app.finance.overview.summary.useQuery(
    { currencyCode: chosenCurrency, timezoneOffset: timezoneOffset() },
    { placeholderData: (previous) => previous },
  )
  return {
    data: query.data,
    /** What the selector shows: a new choice at once, while its amounts are still loading. */
    selectedCurrency: chosenCurrency ?? query.data?.currencyCode,
    setCurrency,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
  }
}
