// Plain values for activity-history validation. Actions mirror `enum AuditAction` in schema.prisma.

export const AUDIT_ACTIONS = ["CREATE", "UPDATE", "DELETE"] as const;
export type AuditActionValue = (typeof AUDIT_ACTIONS)[number];

export const ACTIVITY_HISTORY_PAGE_SIZE = 20;
export const ACTIVITY_HISTORY_ENTITY_MAX_LENGTH = 50;
