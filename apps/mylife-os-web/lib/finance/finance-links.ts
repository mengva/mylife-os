import type { Route } from "next"

// Links between finance pages that more than one feature builds or reads.

/** Query parameter of the debts page: show only the debts with this contact. */
export const DEBTS_CONTACT_PARAM = "contact"

export const debtsWithContactHref = (contactId: string): Route =>
  `/finance/debts?${DEBTS_CONTACT_PARAM}=${encodeURIComponent(contactId)}`
