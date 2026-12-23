import { canManageRole, ROLE_RANK, type UserRoleValue } from "@/server/packages/schema/auth";
import type { AdminMessageKey } from "@/server/locales/admin/locale.admin";
import type { ErrorCode } from "@/server/utils/util.variable";

// Business rules for acting on another user's account (pure, no database).

export interface PolicyDenial {
    key: AdminMessageKey;
    code: ErrorCode;
}

interface Actor {
    userId: string;
    role: string;
}

interface Target {
    id: string;
    role: UserRoleValue;
}

/**
 * An actor may act only on another user with a lower role:
 * ADMIN -> USER; SUPER_ADMIN -> ADMIN and USER. Nobody acts on themselves.
 * Because SUPER_ADMIN accounts can't be changed through the API, at least one stays active.
 */
export const checkCanManage = (actor: Actor, target: Target): PolicyDenial | null => {
    if (actor.userId === target.id) return { key: "cannotManageSelf", code: "BAD_REQUEST" };
    if (!canManageRole(actor.role, target.role)) return { key: "cannotManageUser", code: "FORBIDDEN" };
    return null;
};

/** The new role must also be lower than the actor's own role. */
export const checkCanAssignRole = (actor: Actor, target: Target, role: UserRoleValue): PolicyDenial | null =>
    checkCanManage(actor, target) ??
    (canManageRole(actor.role, role) && ROLE_RANK[role] < ROLE_RANK.SUPER_ADMIN
        ? null
        : { key: "cannotAssignRole", code: "FORBIDDEN" });

/** A new user's role must be lower than the actor's own role (never SUPER_ADMIN). */
export const checkCanCreateWithRole = (actor: Actor, role: UserRoleValue): PolicyDenial | null =>
    canManageRole(actor.role, role) && ROLE_RANK[role] < ROLE_RANK.SUPER_ADMIN
        ? null
        : { key: "cannotAssignRole", code: "FORBIDDEN" };
