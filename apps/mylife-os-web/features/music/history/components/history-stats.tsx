"use client"

import { CircleCheck, Clock, Headphones, Music2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { FinanceStatCard } from "@/components/finance/finance-stat-card"
import { splitHoursMinutes } from "@/lib/music/music-format"
import { NS } from "../history.constants"
import type { HistorySummary } from "../history.types"

export function HistoryStats({ summary }: { summary: HistorySummary | undefined }) {
  const { t } = useT(NS)
  const time = splitHoursMinutes(summary?.totalListenedSeconds ?? 0)

  return (
    <div className="grid grid-cols-1 gap-3.5 min-[480px]:grid-cols-2 lg:grid-cols-4">
      <FinanceStatCard icon={Headphones} label={t("stats.listens")} value={summary ? String(summary.totalListens) : "—"} />
      <FinanceStatCard
        icon={Clock}
        label={t("stats.time")}
        value={summary ? t("stats.timeValue", { hours: time.hours, minutes: time.minutes }) : "—"}
        tone="wants"
      />
      <FinanceStatCard
        icon={Music2}
        label={t("stats.songs")}
        value={summary ? String(summary.distinctSongs) : "—"}
        tone="needs"
      />
      <FinanceStatCard
        icon={CircleCheck}
        label={t("stats.completed")}
        value={summary ? `${summary.completedPercent}%` : "—"}
        tone="income"
      />
    </div>
  )
}
