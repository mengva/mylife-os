"use client"

import { useT } from "next-i18next/client"
import { Badge } from "@workspace/ui/components/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@workspace/ui/components/table"
import type { Locale } from "@workspace/shared/locale/common"
import type { Permission } from "@workspace/shared/schema/auth"
import { NS } from "../users.constants"
import type { AdminUser, PendingUserAction } from "../users.types"
import { formatDateTime, fullName, roleVariant } from "../users.utils"
import { UserActionsMenu } from "./user-actions-menu"

interface Props {
  users: AdminUser[]
  locale: Locale
  actor: { userId: string; role: string }
  can: (permission: Permission) => boolean
  onAction: (action: PendingUserAction) => void
}

export function UsersTable({ users, locale, actor, can, onAction }: Props) {
  const { t } = useT(NS)

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("table.user")}</TableHead>
          <TableHead className="hidden md:table-cell">{t("table.phone")}</TableHead>
          <TableHead>{t("table.role")}</TableHead>
          <TableHead>{t("table.status")}</TableHead>
          <TableHead className="hidden lg:table-cell">{t("table.lastActive")}</TableHead>
          <TableHead className="hidden xl:table-cell">{t("table.createdAt")}</TableHead>
          <TableHead className="w-12">
            <span className="sr-only">{t("table.actions")}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.id}>
            <TableCell>
              <div className="font-medium">
                {fullName(user)}
                {user.id === actor.userId && (
                  <span className="ml-2 text-xs font-normal text-muted-foreground">{t("table.you")}</span>
                )}
              </div>
              <div className="text-xs text-muted-foreground">{user.email}</div>
            </TableCell>
            <TableCell className="hidden whitespace-nowrap md:table-cell">{user.phone}</TableCell>
            <TableCell>
              <Badge variant={roleVariant(user.role)}>{t(`role.${user.role}`)}</Badge>
            </TableCell>
            <TableCell>
              <Badge variant={user.isActive ? "secondary" : "destructive"}>
                {t(user.isActive ? "status.ACTIVE" : "status.INACTIVE")}
              </Badge>
            </TableCell>
            <TableCell className="hidden whitespace-nowrap lg:table-cell">
              <div>{user.lastActiveAt ? formatDateTime(user.lastActiveAt, locale) : t("table.never")}</div>
              <div className="text-xs text-muted-foreground">
                {t("table.sessions", { count: user.activeSessionCount })}
              </div>
            </TableCell>
            <TableCell className="hidden whitespace-nowrap xl:table-cell">
              {formatDateTime(user.createdAt, locale)}
            </TableCell>
            <TableCell className="text-right">
              <UserActionsMenu user={user} actor={actor} can={can} onAction={onAction} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
