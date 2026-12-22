"use client"

import { Repeat } from "lucide-react"
import { useT } from "next-i18next/client"
import { NS } from "../overview.constants"
import type { ReportHabits } from "../overview.types"
import { ReportBarRow } from "./report-bar-row"
import { ReportEmpty, ReportSection } from "./report-section"

export function HabitsReport({ habits }: { habits: ReportHabits }) {
  const { t } = useT(NS)

  return (
    <ReportSection icon={Repeat} title={t("habits.title")}>
      {habits.activeHabits === 0 ? (
        <ReportEmpty>{t("habits.empty")}</ReportEmpty>
      ) : (
        <>
          <div>
            <p className="text-3xl font-bold tabular-nums">{habits.rate}%</p>
            <p className="text-sm text-muted-foreground">
              {t("habits.activeDays", { active: habits.activeDays, days: habits.days })}
            </p>
          </div>
          <div className="space-y-3">
            {habits.top.map((habit) => (
              <ReportBarRow
                key={habit.id}
                label={habit.name}
                value={`${habit.rate}%`}
                percent={habit.rate}
                hint={t("habits.checkins", { done: habit.done, expected: habit.expected })}
              />
            ))}
          </div>
        </>
      )}
    </ReportSection>
  )
}
