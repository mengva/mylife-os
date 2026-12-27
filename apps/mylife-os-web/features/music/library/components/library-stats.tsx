"use client"

import { Clock, Disc3, Headphones, Music2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { FinanceStatCard } from "@/components/finance/finance-stat-card"
import { splitHoursMinutes } from "@/lib/music/music-format"
import { NS } from "../library.constants"
import type { LibraryStats as LibraryStatsData } from "../library.types"

export function LibraryStats({ stats }: { stats: LibraryStatsData | undefined }) {
  const { t } = useT(NS)
  const time = splitHoursMinutes(stats?.totalDurationSeconds ?? 0)
  const show = (value: number | undefined) => (value === undefined ? "—" : String(value))

  return (
    <div className="grid grid-cols-1 gap-3.5 min-[480px]:grid-cols-2 lg:grid-cols-4">
      <FinanceStatCard icon={Disc3} label={t("stats.audios")} value={show(stats?.totalAudios)} />
      <FinanceStatCard icon={Music2} label={t("stats.songs")} value={show(stats?.songsWithAudio)} tone="needs" />
      <FinanceStatCard
        icon={Clock}
        label={t("stats.time")}
        value={stats ? t("stats.timeValue", { hours: time.hours, minutes: time.minutes }) : "—"}
        tone="wants"
      />
      <FinanceStatCard icon={Headphones} label={t("stats.plays")} value={show(stats?.totalListens)} tone="savings" />
    </div>
  )
}
