"use client"

import { Smile } from "lucide-react"
import { useT } from "next-i18next/client"
import { MOODS } from "@/features/daily-life/journal"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../overview.constants"
import type { ReportMood } from "../overview.types"
import { share } from "../overview.utils"
import { ReportBarRow } from "./report-bar-row"
import { ReportEmpty, ReportSection } from "./report-section"

const MOOD_BY_KEY = new Map(MOODS.map((m) => [m.key as string, m]))

export function MoodReport({ mood }: { mood: ReportMood }) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const largest = Math.max(...mood.top.map((m) => m.count), 0)

  return (
    <ReportSection icon={Smile} title={t("mood.title")} subtitle={t("mood.entries", { count: mood.entries })}>
      {mood.entries === 0 ? (
        <ReportEmpty>{t("mood.empty")}</ReportEmpty>
      ) : (
        <div className="space-y-3">
          {mood.top.map((entry) => {
            const item = MOOD_BY_KEY.get(entry.mood)
            return (
              <ReportBarRow
                key={entry.mood}
                label={
                  <>
                    <span className="mr-1.5" aria-hidden>{item?.emoji ?? "•"}</span>
                    {item?.label[locale] ?? entry.mood}
                  </>
                }
                value={t("mood.days", { count: entry.count })}
                percent={share(entry.count, largest)}
                barClass="bg-health"
              />
            )
          })}
        </div>
      )}
    </ReportSection>
  )
}
