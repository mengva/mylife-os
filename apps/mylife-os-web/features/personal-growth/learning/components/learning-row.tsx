"use client"

import { ExternalLink, GraduationCap, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../learning.constants"
import type { LearningRecord } from "../learning.types"
import { formatLongDate } from "../learning.utils"

export function LearningRow({ record, onDelete }: { record: LearningRecord; onDelete: () => void }) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const meta = [formatLongDate(record.learnedAt, locale), t("minutes", { count: record.durationMinutes }), record.description]
    .filter(Boolean)
    .join(" · ")

  return (
    <div className="flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-brand-soft/50">
      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
        <GraduationCap className="size-4.5" aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <b className="block truncate font-semibold">{record.title}</b>
        <small className="block truncate text-muted-foreground">{meta}</small>
      </div>
      <span className="hidden shrink-0 rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground sm:inline">
        {record.topic ?? t("general")}
      </span>
      {record.resourceUrl && (
        <a
          href={record.resourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ variant: "outline", size: "icon-sm" })}
          aria-label={t("openResource")}
          title={t("openResource")}
        >
          <ExternalLink className="size-3.5" />
        </a>
      )}
      <Button variant="outline" size="icon-sm" onClick={onDelete} aria-label={t("delete")} title={t("delete")}>
        <Trash2 className="size-3.5" />
      </Button>
    </div>
  )
}
