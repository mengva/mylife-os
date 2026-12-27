"use client"

import { useT } from "next-i18next/client"
import { NS } from "../goals.constants"
import { formatMomentDay } from "@/lib/dates/dates"
import { daysUntil, formatDate } from "../goals.utils"
import type { Goal } from "../goals.types"

export function GoalDue({ goal }: { goal: Goal }) {
    const { t } = useT(NS)

    if (goal.status === "COMPLETED") {
        const date = goal.completedAt ? formatMomentDay(goal.completedAt) : formatDate(goal.targetDate)
        return <>{t("due.doneOn", { date })}</>
    }
    if (!goal.targetDate) return <>{t("due.noDeadline")}</>

    const n = daysUntil(goal.targetDate)
    return n < 0 ? (
        <span className="font-semibold text-destructive">{t("due.overdue", { count: -n })}</span>
    ) : (
        <>{t("due.left", { count: n })}</>
    )
}
