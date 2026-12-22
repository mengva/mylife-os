"use client"

import { Target } from "lucide-react"
import { useT } from "next-i18next/client"
import { formatDateOnly } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../overview.constants"
import type { ReportGoals } from "../overview.types"
import { ReportBarRow } from "./report-bar-row"
import { ReportEmpty, ReportSection } from "./report-section"

const STATUS_ORDER = ["IN_PROGRESS", "NOT_STARTED", "COMPLETED", "CANCELLED"] as const

export function GoalsReport({ goals }: { goals: ReportGoals }) {
  const { t } = useT(NS)
  const locale = useAppLocale()

  return (
    <ReportSection icon={Target} title={t("goals.title")}>
      {goals.total === 0 ? (
        <ReportEmpty>{t("goals.empty")}</ReportEmpty>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
            <div>
              <p className="text-3xl font-bold tabular-nums">{goals.averageProgress}%</p>
              <p className="text-sm text-muted-foreground">{t("goals.average")}</p>
            </div>
            <p className="text-sm text-muted-foreground">
              {t("goals.completedInPeriod", { count: goals.completedInPeriod })}
            </p>
          </div>
          <ul className="flex flex-wrap gap-2 text-xs">
            {STATUS_ORDER.map((status) => (
              <li key={status} className="rounded-full border border-border bg-muted px-2.5 py-1">
                {t(`goals.status.${status}`)} · <b className="tabular-nums">{goals.byStatus[status]}</b>
              </li>
            ))}
          </ul>
          {goals.active.length > 0 && (
            <div className="space-y-3">
              {goals.active.map((goal) => (
                <ReportBarRow
                  key={goal.id}
                  label={goal.title}
                  value={`${goal.progress}%`}
                  percent={goal.progress}
                  hint={goal.targetDate ? t("goals.due", { date: formatDateOnly(goal.targetDate, locale) }) : t("goals.noDeadline")}
                />
              ))}
            </div>
          )}
        </>
      )}
    </ReportSection>
  )
}
