"use client"

import { type ReactNode, useState } from "react"
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@workspace/ui/components/select"
import { Loading } from "@/components/common/loading"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { useTrash } from "../hooks/use-trash"
import { ALL, ENTITIES, NS, RETENTION_DAYS } from "../trash.constants"
import type { TrashEntityFilter, TrashItem } from "../trash.types"
import { itemTitle } from "../trash.utils"
import { TrashItemRow } from "./trash-item-row"

type PendingConfirm = { kind: "deleteForever"; item: TrashItem } | { kind: "empty" }

export default function TrashPage() {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const [entity, setEntity] = useState<TrashEntityFilter>(ALL)
  const [page, setPage] = useState(1)
  const [pending, setPending] = useState<PendingConfirm>({ kind: "empty" })
  // Separate from `pending`, so the dialog keeps its text while it closes.
  const [confirmOpen, setConfirmOpen] = useState(false)

  const askConfirm = (next: PendingConfirm) => {
    setPending(next)
    setConfirmOpen(true)
  }
  const trash = useTrash(entity, page)

  // Back one page when the last item of the last page is gone.
  if (!trash.fetching && page > trash.pageCount) setPage(trash.pageCount)

  const changeEntity = (value: TrashEntityFilter | null) => {
    setPage(1)
    setEntity(value ?? ALL)
  }

  const confirm = async () => {
    try {
      if (pending.kind === "empty") await trash.empty()
      else await trash.deleteForever(pending.item.id)
    } catch {
      // The error toast is shown; keep the dialog open to retry.
      return false
    }
  }

  const entityItems = [
    { value: ALL, label: t("filters.all") },
    ...ENTITIES.map((value) => ({ value, label: t(`entity.${value}`) })),
  ]

  let content: ReactNode
  if (trash.loading) {
    content = <Loading />
  } else if (trash.error) {
    content = <p className="p-8 text-center text-destructive">{t("error.load")}</p>
  } else if (trash.items.length === 0) {
    content = (
      <p className="p-8 text-center text-muted-foreground">
        {entity === ALL ? t("emptyList", { days: RETENTION_DAYS }) : t("emptyFiltered")}
      </p>
    )
  } else {
    content = (
      <ul className="divide-y divide-border">
        {trash.items.map((item) => (
          <TrashItemRow
            key={item.id}
            item={item}
            locale={locale}
            disabled={trash.busy}
            onRestore={(target) => void trash.restore(target.id).catch(() => undefined)}
            onDeleteForever={(target) => askConfirm({ kind: "deleteForever", item: target })}
          />
        ))}
      </ul>
    )
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Trash2 className="size-6 text-primary" aria-hidden="true" />
            <h1 className="text-2xl font-semibold">{t("title")}</h1>
          </div>
          <p className="mt-1 text-muted-foreground">{t("subtitle", { days: RETENTION_DAYS })}</p>
        </div>
        <Button
          variant="destructive"
          disabled={trash.busy || (entity === ALL && trash.total === 0)}
          onClick={() => askConfirm({ kind: "empty" })}
        >
          <Trash2 className="size-4" aria-hidden="true" />
          {t("emptyTrash")}
        </Button>
      </header>

      <div className="max-w-xs">
        <Select items={entityItems} value={entity} onValueChange={changeEntity}>
          <SelectTrigger className="w-full" aria-label={t("filters.label")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {entityItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <section
        className={`overflow-hidden rounded-2xl border border-border bg-card text-card-foreground transition-opacity ${
          trash.fetching && !trash.loading ? "opacity-70" : ""
        }`}
        aria-busy={trash.fetching}
      >
        {content}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border p-3 text-sm text-muted-foreground">
          <span>{t("items", { count: trash.total })}</span>
          <div className="flex items-center gap-2">
            <span>{t("page", { page, pages: trash.pageCount })}</span>
            <Button
              variant="outline"
              size="icon"
              aria-label={t("previous")}
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label={t("next")}
              disabled={page >= trash.pageCount}
              onClick={() => setPage((current) => current + 1)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </footer>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={pending.kind === "empty" ? t("confirm.emptyTitle") : t("confirm.deleteForeverTitle")}
        description={
          pending.kind === "deleteForever"
            ? t("confirm.deleteForeverDescription", { name: itemTitle(pending.item, t, locale) })
            : t("confirm.emptyDescription")
        }
        confirmLabel={pending.kind === "empty" ? t("emptyTrash") : t("deleteForever")}
        cancelLabel={t("confirm.cancel")}
        variant="destructive"
        onConfirm={confirm}
      />
    </div>
  )
}
