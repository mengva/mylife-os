"use client"

import { useT } from "next-i18next/client"
import { Badge } from "@workspace/ui/components/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@workspace/ui/components/table"
import type { Locale } from "@workspace/shared/locale/common"
import { NS } from "../activity-history.constants"
import type { AuditEvent } from "../activity-history.types"
import { actionVariant, entityName, formatDateTime } from "../activity-history.utils"

interface Props {
  events: AuditEvent[]
  locale: Locale
  onSelect: (event: AuditEvent) => void
}

export function ActivityHistoryTable({ events, locale, onSelect }: Props) {
  const { t } = useT(NS)

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("table.action")}</TableHead>
          <TableHead>{t("table.entity")}</TableHead>
          <TableHead className="hidden md:table-cell">{t("table.record")}</TableHead>
          <TableHead>{t("table.description")}</TableHead>
          <TableHead>{t("table.date")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {events.map((event) => (
          <TableRow
            key={event.id}
            tabIndex={0}
            className="cursor-pointer focus-visible:bg-muted focus-visible:outline-none"
            onClick={() => onSelect(event)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                onSelect(event)
              }
            }}
          >
            <TableCell>
              <Badge variant={actionVariant(event.action)}>{t(`action.${event.action}`)}</Badge>
            </TableCell>
            <TableCell className="font-medium">{entityName(event.entity, t)}</TableCell>
            <TableCell className="hidden max-w-40 truncate font-mono text-xs text-muted-foreground md:table-cell">
              {event.entityId}
            </TableCell>
            <TableCell>
              <div>{event.description || "—"}</div>
              {event.changedFields.length > 0 && (
                <div className="text-xs text-muted-foreground">
                  {t("table.changed", { count: event.changedFields.length })}
                </div>
              )}
            </TableCell>
            <TableCell className="whitespace-nowrap">{formatDateTime(event.createdAt, locale)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
