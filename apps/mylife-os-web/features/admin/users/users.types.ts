import type { RouterOutputs } from "@/lib/trpc/types"
import type { UserRoleValue } from "@workspace/shared/schema/auth"
import type { AdminUserStatusValue, AssignableUserRoleValue } from "@workspace/shared/schema/admin"

type AdminUsersOutputs = RouterOutputs["app"]["admin"]["users"]

export type AdminUsersPageResult = AdminUsersOutputs["list"]
export type AdminUser = AdminUsersPageResult["result"][number]
export type UserRole = UserRoleValue
export type AssignableRole = AssignableUserRoleValue
export type UserStatus = AdminUserStatusValue

/** Filter values as chosen in the form ("" = no filter). */
export interface AdminUsersFilters {
  search: string
  role: UserRole | ""
  status: UserStatus | ""
}

/** An action waiting for confirmation. */
export type PendingUserAction =
  | { kind: "status"; user: AdminUser; isActive: boolean }
  | { kind: "role"; user: AdminUser; role: AssignableRole }
  | { kind: "revoke"; user: AdminUser }
