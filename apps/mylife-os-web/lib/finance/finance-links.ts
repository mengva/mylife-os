// Links between finance pages that more than one feature builds or reads.

/** Query parameter of the debts page: show only the debts with this contact. */
export const DEBTS_CONTACT_PARAM = "contact"

export const debtsWithContactHref = (contactId: string) =>
  `/finance/debts?${DEBTS_CONTACT_PARAM}=${encodeURIComponent(contactId)}`
