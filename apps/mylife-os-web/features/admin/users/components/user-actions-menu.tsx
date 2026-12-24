"use client"

import { LogOut, MoreHorizontal, ShieldCheck, UserCheck, UserRound, UserX } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { canManageRole, type Permission } from "@workspace/shared/schema/auth"
import { ASSIGNABLE_ROLES, NS } from "../users.constants"
import type { AdminUser, PendingUserAction } from "../users.types"
import { fullName } from "../users.utils"

interface Props {
  user: AdminUser
  /** The signed-in admin. */
  actor: { userId: string; role: string }
  can: (permission: Permission) => boolean
  onAction: (action: PendingUserAction) => void
}

/**
 * Actions on one user, following the same rules as the backend:
 * never on yourself, and only on users with a lower role.
 */
export function UserActionsMenu({ user, actor, can, onAction }: Props) {
  const { t } = useT(NS)

  const manageable = user.id !== actor.userId && canManageRole(actor.role, user.role)
  const canStatus = manageable && can("user:update-status")
  const canRevoke = manageable && can("user:revoke-sessions")
  const roleOptions =
    manageable && can("user:update-role")
      ? ASSIGNABLE_ROLES.filter((role) => role !== user.role && canManageRole(actor.role, role))
      : []

  if (!canStatus && !canRevoke && roleOptions.length === 0) {
    return <span className="sr-only">{t("actions.none")}</span>
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon" aria-label={t("actions.label", { name: fullName(user) })}>
            <MoreHorizontal className="size-4" aria-hidden="true" />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="min-w-52">
        {roleOptions.map((role) => (
          <DropdownMenuItem key={role} onClick={() => onAction({ kind: "role", user, role })}>
            {role === "ADMIN" ? <ShieldCheck aria-hidden="true" /> : <UserRound aria-hidden="true" />}
            {t(`actions.makeRole.${role}`)}
          </DropdownMenuItem>
        ))}
        {roleOptions.length > 0 && (canRevoke || canStatus) && <DropdownMenuSeparator />}
        {canRevoke && (
          <DropdownMenuItem
            disabled={user.activeSessionCount === 0}
            onClick={() => onAction({ kind: "revoke", user })}
          >
            <LogOut aria-hidden="true" />
            {t("actions.revokeSessions")}
          </DropdownMenuItem>
        )}
        {canStatus &&
          (user.isActive ? (
            <DropdownMenuItem variant="destructive" onClick={() => onAction({ kind: "status", user, isActive: false })}>
              <UserX aria-hidden="true" />
              {t("actions.deactivate")}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => onAction({ kind: "status", user, isActive: true })}>
              <UserCheck aria-hidden="true" />
              {t("actions.activate")}
            </DropdownMenuItem>
          ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
