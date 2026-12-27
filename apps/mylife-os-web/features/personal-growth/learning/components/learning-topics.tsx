"use client"

import { PieChart } from "lucide-react"
import { useT } from "next-i18next/client"
import { formatMinutes } from "@/lib/i18n/format-minutes"
import { NS } from "../learning.constants"
import type { LearningTopicTotal } from "../learning.types"
import { share } from "../learning.utils"

export function LearningTopics({ topics }: { topics: LearningTopicTotal[] }) {
  const { t } = useT(NS)
  const { t: tCommon } = useT("translation")
  const total = topics.reduce((sum, row) => sum + row.minutes, 0)

  return (
    <section className="rounded-2xl bg-card p-5 text-card-foreground">
      <h2 className="mb-3 flex items-center gap-2 font-semibold">
        <PieChart className="size-4.5 text-muted-foreground" aria-hidden />
        {t("topics.title")}
      </h2>
      {topics.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{t("topics.empty")}</p>
      ) : (
        <div className="space-y-3">
          {topics.map((row) => {
            const percent = share(row.minutes, total)
            return (
              <div key={row.topic ?? "__none"} className="space-y-1.5">
                <div className="flex justify-between gap-3 text-[13px]">
                  <span className="truncate text-muted-foreground">{row.topic ?? t("general")}</span>
                  <b className="shrink-0 tabular-nums">
                    {formatMinutes(row.minutes, tCommon)} · {percent}%
                  </b>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
