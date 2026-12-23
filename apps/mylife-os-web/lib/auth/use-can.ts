"use client"

import { useCallback, useContext } from "react"
import { UserAuthContext } from "@/lib/auth/user-auth-context"
import { can, type Permission } from "@/server/packages/schema/auth"

/**
 * Permission check for the signed-in user (shared ROLE_PERMISSIONS).
 * Only hides UI: the backend checks every permission again.
 */
export function useCan() {
  const role = useContext(UserAuthContext)?.userRole
  return useCallback((permission: Permission) => can(role, permission), [role])
}
