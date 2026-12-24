import { USER_ROLES } from "@workspace/shared/schema/auth"
import { ADMIN_USER_STATUSES, ADMIN_USERS_PAGE_SIZE, ASSIGNABLE_USER_ROLES } from "@workspace/shared/schema/admin"

// Namespace for this page's translations
export const NS = "admin/users"

export const ROLES = USER_ROLES
export const STATUSES = ADMIN_USER_STATUSES
export const ASSIGNABLE_ROLES = ASSIGNABLE_USER_ROLES
export const PAGE_SIZE = ADMIN_USERS_PAGE_SIZE

/** Length of the password filled in for a new user (shared schema allows 6-128). */
export const GENERATED_PASSWORD_LENGTH = 14

/** Wait this long after typing before searching. */
export const SEARCH_DEBOUNCE_MS = 300

/** Select value meaning "no filter". */
export const ALL = "all"
