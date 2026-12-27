"use client"

import { useT } from "next-i18next/client"
import { Badge } from "@workspace/ui/components/badge"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Loading } from "@/components/common/loading"
import type { Locale } from "@workspace/shared/locale/common"
import { useActivityHistoryDetail } from "../hooks/use-activity-history"
import { NS } from "../activity-history.constants"
import type { AuditEvent, AuditEventDetail } from "../activity-history.types"
import { actionVariant, displayValue, entityName, formatDateTime } from "../activity-history.utils"

/** Fields that differ between the old and new data (falls back to the stored list). */
const getChangedFields = (event: AuditEventDetail) => {
  if (event.changedFields.length > 0) return event.changedFields
  const fields = new Set([...Object.keys(event.oldData ?? {}), ...Object.keys(event.newData ?? {})])
  return Array.from(fields).filter(
    (field) => JSON.stringify(event.oldData?.[field]) !== JSON.stringify(event.newData?.[field])
  )
}

function DetailBody({ detail }: { detail: AuditEventDetail }) {
  const { t } = useT(NS)
  const empty = t("details.noValue")
  const changedFields = detail.action === "UPDATE" ? getChangedFields(detail) : []

  return (
    <div className="space-y-4">
      {changedFields.length > 0 && (
        <section>
          <h3 className="mb-2 font-semibold">{t("details.changedFields")}</h3>
          <div className="overflow-hidden rounded-xl border border-border">
            <div className="hidden grid-cols-3 gap-2 bg-muted px-3 py-2 text-xs font-medium text-muted-foreground md:grid">
              <span>{t("details.field")}</span>
              <span>{t("details.before")}</span>
              <span>{t("details.after")}</span>
            </div>
            {changedFields.map((field) => (
              <div key={field} className="grid gap-2 border-t border-border p-3 first:border-t-0 md:grid-cols-3">
                <strong className="text-sm">{field}</strong>
                <pre className="whitespace-pre-wrap break-words text-xs text-muted-foreground line-through decoration-destructive/60">
                  {displayValue(detail.oldData?.[field], empty)}
                </pre>
                <pre className="whitespace-pre-wrap break-words text-xs text-foreground">
                  {displayValue(detail.newData?.[field], empty)}
                </pre>
              </div>
            ))}
          </div>
        </section>
      )}

      {detail.action !== "UPDATE" && (
        <div className="grid gap-4 md:grid-cols-2">
          {detail.oldData && (
            <section>
              <h3 className="mb-2 font-semibold">{t("details.previousData")}</h3>
              <pre className="max-h-72 overflow-auto rounded-xl bg-muted p-3 text-xs">
                {JSON.stringify(detail.oldData, null, 2)}
              </pre>
            </section>
          )}
          {detail.newData && (
            <section>
              <h3 className="mb-2 font-semibold">{t("details.updatedData")}</h3>
              <pre className="max-h-72 overflow-auto rounded-xl bg-muted p-3 text-xs">
                {JSON.stringify(detail.newData, null, 2)}
              </pre>
            </section>
          )}
        </div>
      )}

      {(detail.userAgent || detail.ipAddress) && (
        <dl className="grid gap-3 rounded-xl bg-tint p-3 text-xs md:grid-cols-2">
          {detail.userAgent && (
            <div className="min-w-0">
              <dt className="text-muted-foreground">{t("details.device")}</dt>
              <dd className="break-words">{detail.userAgent}</dd>
            </div>
          )}
          {detail.ipAddress && (
            <div>
              <dt className="text-muted-foreground">{t("details.ipAddress")}</dt>
              <dd className="font-mono">{detail.ipAddress}</dd>
            </div>
          )}
        </dl>
      )}
    </div>
  )
}

interface Props {
  event: AuditEvent | null
  locale: Locale
  onClose: () => void
}

export default function ActivityHistoryDetails({ event, locale, onClose }: Props) {
  const { t } = useT(NS)
  const { detail, loading, error } = useActivityHistoryDetail(event?.id ?? null)

  if (!event) return null

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            <Badge variant={actionVariant(event.action)}>{t(`action.${event.action}`)}</Badge>
            <span>{entityName(event.entity, t)}</span>
            <span className="font-mono text-xs text-muted-foreground">#{event.entityId}</span>
          </DialogTitle>
          <DialogDescription>
            {event.description || t("details.fallbackDescription")} · {formatDateTime(event.createdAt, locale)}
          </DialogDescription>
        </DialogHeader>
        {loading ? (
          <Loading />
        ) : error || !detail ? (
          <p className="text-sm text-destructive">{t("error.load")}</p>
        ) : (
          <DetailBody detail={detail} />
        )}
      </DialogContent>
    </Dialog>
  )
}
