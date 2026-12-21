"use client"

import { AlarmClock, Flag, Gauge, Trophy } from "lucide-react"
import { useT } from "next-i18next/client"
import { NS } from "../goals.constants"
import { isOverdue } from "../goals.utils"
import type { Goal } from "../goals.types"

export function GoalStats({ goals }: { goals: Goal[] }) {
    const { t } = useT(NS)
    const avg = goals.length ? Math.round(goals.reduce((a, g) => a + g.progress, 0) / goals.length) : 0

    const items = [
        { icon: Flag, value: goals.length, label: t("stats.total") },
        { icon: Gauge, value: `${avg}%`, label: t("stats.average") },
        { icon: Trophy, value: goals.filter((g) => g.status === "COMPLETED").length, label: t("stats.completed") },
        { icon: AlarmClock, value: goals.filter(isOverdue).length, label: t("stats.overdue") },
    ]

    return (
        <div className="grid grid-cols-1 gap-3.5 min-[480px]:grid-cols-2 lg:grid-cols-4">
            {items.map(({ icon: Icon, value, label }) => (
                <div key={label} className="flex items-center gap-3 rounded-2xl bg-card p-4">
                    <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="size-5" />
                    </div>
                    <div>
                        <b className="block text-xl font-bold leading-tight">{value}</b>
                        <small className="text-muted-foreground">{label}</small>
                    </div>
                </div>
            ))}
        </div>
    )
}
