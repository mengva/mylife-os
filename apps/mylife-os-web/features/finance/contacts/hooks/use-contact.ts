"use client"

import trpc from "@/lib/trpc/client"

/** One contact (e.g. for a filter label in another page); nothing is loaded for null. */
export function useContact(contactId: string | null) {
  const query = trpc.app.finance.contacts.get.useQuery(
    { contactId: contactId ?? "" },
    { enabled: contactId !== null, retry: false }
  )
  return { contact: query.data ?? null, isLoading: query.isLoading && contactId !== null, isError: query.isError }
}
