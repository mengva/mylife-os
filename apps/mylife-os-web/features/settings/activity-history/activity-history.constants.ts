import { ACTIVITY_HISTORY_PAGE_SIZE, AUDIT_ACTIONS } from "@/server/packages/schema/settings"

// Namespace for this page's translations
export const NS = "settings/activity-history"

export const ACTIONS = AUDIT_ACTIONS
export const PAGE_SIZE = ACTIVITY_HISTORY_PAGE_SIZE

/** Wait this long after typing before searching. */
export const SEARCH_DEBOUNCE_MS = 300

/** Select value meaning "no filter". */
export const ALL = "all"
