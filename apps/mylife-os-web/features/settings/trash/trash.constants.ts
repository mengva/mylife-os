import { TRASH_ENTITIES, TRASH_PAGE_SIZE, TRASH_RETENTION_DAYS } from "@/server/packages/schema/settings"

// Namespace for this page's translations
export const NS = "settings/trash"

export const ENTITIES = TRASH_ENTITIES
export const PAGE_SIZE = TRASH_PAGE_SIZE
export const RETENTION_DAYS = TRASH_RETENTION_DAYS

/** Filter value meaning "every type". */
export const ALL = "all"

/** How long the "Undo" toast stays after a delete. */
export const UNDO_TOAST_MS = 8000
