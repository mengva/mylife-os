"use client"

import { CheckCircle2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { formatDateOnly, todayDateOnly } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../overview.constants"
import type { DashboardActivities } from "../overview.types"
import { formatTime } from "../overview.utils"
import { DashboardEmpty, DashboardPanel, DashboardPanelTitle } from "./dashboard-panel"

/** Activities on the period's end date ("Today" when the period ends today). */
export function DayActivities({ activities }: { activities: DashboardActivities }) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const title = activities.date === todayDateOnly() ? t("activities.today") : formatDateOnly(activities.date, locale)
  const more = activities.total - activities.items.length

  return (
    <DashboardPanel>
      <DashboardPanelTitle href="/daily-life/activities">{title}</DashboardPanelTitle>
      {activities.items.length === 0 ? (
        <DashboardEmpty>{t("activities.empty")}</DashboardEmpty>
      ) : (
        <ul className="space-y-3">
          {activities.items.map((item) => (
            <li key={item.id} className="grid grid-cols-[48px_1fr] gap-2.5">
              <time className="text-sm text-muted-foreground" dateTime={item.startAt}>
                {item.isAllDay ? t("activities.allDay") : formatTime(item.startAt, locale)}
              </time>
              <div
                className={cn(
                  "flex min-w-0 items-start justify-between gap-2 border-l-[3px] border-brand pl-3 text-sm font-medium",
                  item.isCompleted && "text-muted-foreground",
                )}
              >
                <span className="min-w-0">
                  <span className={cn("block truncate", item.isCompleted && "line-through")}>{item.title}</span>
                  {item.categoryName && (
                    <small className="mt-0.5 block text-xs font-normal text-muted-foreground">{item.categoryName}</small>
                  )}
                </span>
                {item.isCompleted && (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-income" aria-label={t("activities.done")} />
                )}
              </div>
            </li>
          ))}
          {more > 0 && <li className="pl-[58px] text-xs text-muted-foreground">{t("activities.more", { count: more })}</li>}
        </ul>
      )}
    </DashboardPanel>
  )
}
