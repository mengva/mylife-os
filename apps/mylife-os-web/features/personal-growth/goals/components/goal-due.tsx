"use client"

import { useT } from "next-i18next/client"
import { NS } from "../goals.constants"
import { dateLocale, daysUntil, formatDate } from "../goals.utils"
import type { Goal } from "../goals.types"

export function GoalDue({ goal }: { goal: Goal }) {
    const { t, i18n } = useT(NS)

    if (goal.status === "COMPLETED") {
        return <>{t("due.doneOn", { date: formatDate(goal.completedAt ?? goal.targetDate, dateLocale(i18n.language)) })}</>
    }
    if (!goal.targetDate) return <>{t("due.noDeadline")}</>

    const n = daysUntil(goal.targetDate)
    return n && n < 0 ? (
        <span className="font-semibold text-destructive">{t("due.overdue", { count: -n })}</span>
    ) : (
        <>{t("due.left", { count: n })}</>
    )
}
