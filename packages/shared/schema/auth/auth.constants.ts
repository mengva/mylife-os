// Plain auth values and helpers (no Zod, no translated text).

/** Passwords shorter than this are too weak even with a slow password hash. */
export const PASSWORD_MIN_LENGTH = 12;
/** bcrypt hashes at most 72 UTF-8 bytes; reject rather than silently truncate. */
export const PASSWORD_MAX_LENGTH = 72;
export const PASSWORD_MAX_BYTES = 72;
/** Sign-in only: the longest password the older rules allowed, so existing users can still sign in. */
export const SIGN_IN_PASSWORD_MAX_LENGTH = 128;

export const normalizeLaoMobile = (val: string): string => {
    const cleaned = val.replace(/[\s\-()]/g, "");

    if (/^\+85620\d{8}$/.test(cleaned)) {
        return cleaned;
    }

    if (/^85620\d{8}$/.test(cleaned)) {
        return `+${cleaned}`;
    }

    if (/^020\d{8}$/.test(cleaned)) {
        return `+856${cleaned.slice(1)}`;
    }

    if (/^20\d{8}$/.test(cleaned)) {
        return `+856${cleaned}`;
    }

    if (/^\d{8}$/.test(cleaned)) {
        return `+85620${cleaned}`;
    }

    return cleaned;
};

// ==========================================
// Roles & permissions (shared by frontend and backend)
// ==========================================

// Mirrors `enum UserRole` in schema.prisma.
export const USER_ROLES = ["SUPER_ADMIN", "ADMIN", "USER"] as const;
export type UserRoleValue = (typeof USER_ROLES)[number];

/**
 * System permissions. A role only grants system management: each user's own data
 * (journal, finance, chat, ...) is protected by userId ownership, for every role.
 */
export const PERMISSIONS = [
    "user:read",
    "user:create",
    "user:update-status",
    "user:revoke-sessions",
    "user:update-role",
    "audit:read-all",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Record<UserRoleValue, readonly Permission[]> = {
    USER: [],
    ADMIN: ["user:read", "user:create", "user:update-status", "user:revoke-sessions"],
    SUPER_ADMIN: PERMISSIONS,
};

/** Higher rank manages lower rank only. */
export const ROLE_RANK: Record<UserRoleValue, number> = {
    USER: 0,
    ADMIN: 1,
    SUPER_ADMIN: 2,
};

const isUserRole = (role: unknown): role is UserRoleValue =>
    typeof role === "string" && (USER_ROLES as readonly string[]).includes(role);

/** Whether the role has the permission. Unknown or empty roles have none. */
export const can = (role: string | null | undefined, permission: Permission): boolean =>
    isUserRole(role) && ROLE_PERMISSIONS[role].includes(permission);

/** Whether an actor may act on (change status, sessions or role of) a user with `targetRole`. */
export const canManageRole = (actorRole: string | null | undefined, targetRole: string | null | undefined): boolean =>
    isUserRole(actorRole) && isUserRole(targetRole) && ROLE_RANK[actorRole] > ROLE_RANK[targetRole];
