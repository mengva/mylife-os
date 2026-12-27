"use client"

import { GraduationCap } from "lucide-react"
import { useT } from "next-i18next/client"
import { formatMinutes } from "@/lib/i18n/format-minutes"
import { NS } from "../overview.constants"
import type { ReportLearning } from "../overview.types"
import { share } from "../overview.utils"
import { ReportBarRow } from "./report-bar-row"
import { ReportEmpty, ReportSection } from "./report-section"

export function LearningReport({ learning }: { learning: ReportLearning }) {
  const { t } = useT(NS)
  const { t: tCommon } = useT("translation")
  const largest = Math.max(...learning.byTopic.map((r) => r.minutes), 0)

  return (
    <ReportSection icon={GraduationCap} title={t("learning.title")}>
      {learning.sessions === 0 ? (
        <ReportEmpty>{t("learning.empty")}</ReportEmpty>
      ) : (
        <>
          <div>
            <p className="text-3xl font-bold tabular-nums">{formatMinutes(learning.totalMinutes, tCommon)}</p>
            <p className="text-sm text-muted-foreground">{t("learning.sessions", { count: learning.sessions })}</p>
          </div>
          <div className="space-y-3">
            {learning.byTopic.map((row) => (
              <ReportBarRow
                key={row.topic ?? "__general"}
                label={row.topic ?? t("learning.general")}
                value={formatMinutes(row.minutes, tCommon)}
                percent={share(row.minutes, largest)}
                barClass="bg-accent-2"
              />
            ))}
          </div>
        </>
      )}
    </ReportSection>
  )
}
