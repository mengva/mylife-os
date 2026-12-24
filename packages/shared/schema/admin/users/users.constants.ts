// Plain values for admin user management (no Zod, no translated text).
import type { UserRoleValue } from "../../auth/auth.constants";

export const ADMIN_USERS_PAGE_SIZE = 20;
export const ADMIN_USERS_SEARCH_MAX_LENGTH = 100;

/** Account status filter. */
export const ADMIN_USER_STATUSES = ["ACTIVE", "INACTIVE"] as const;
export type AdminUserStatusValue = (typeof ADMIN_USER_STATUSES)[number];

/** Roles that can be given through the API. SUPER_ADMIN is created only by the seed script. */
export const ASSIGNABLE_USER_ROLES = ["ADMIN", "USER"] as const satisfies readonly UserRoleValue[];
export type AssignableUserRoleValue = (typeof ASSIGNABLE_USER_ROLES)[number];
