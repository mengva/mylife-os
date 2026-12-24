"use client"

import trpc from "@/lib/trpc/client"
import { CURRENCY_CODES, DEFAULT_CURRENCY_CODE } from "@workspace/shared/schema/finance"

/** The currency saved in the user's preferences; LAK until it is loaded. */
export function useDefaultCurrency(): string {
  const { data } = trpc.app.settings.preferences.get.useQuery()
  return CURRENCY_CODES.find((code) => code === data?.currencyCode) ?? DEFAULT_CURRENCY_CODE
}
