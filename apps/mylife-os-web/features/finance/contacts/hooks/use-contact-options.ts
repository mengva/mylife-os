"use client"

import trpc from "@/lib/trpc/client"
import { FINANCE_MAX_PAGE_SIZE } from "@workspace/shared/schema/finance"

/** Active contacts to pick from in other forms (e.g. a debt), loaded only while `enabled`. */
export function useContactOptions(enabled: boolean) {
  const query = trpc.app.finance.contacts.list.useQuery(
    { includeInactive: false, page: 1, limit: FINANCE_MAX_PAGE_SIZE },
    { enabled }
  )
  return { contacts: query.data?.items ?? [], isLoading: query.isLoading && enabled }
}
