"use client"

import { useT } from "next-i18next/client"
import { NS } from "../goals.constants"
import { dateLocale, formatDate } from "../goals.utils"
import type { Goal } from "../goals.types"
import { GoalDue } from "./goal-due"
import { GoalStatusBadge } from "./goal-status-badge"

export function GoalCard({ goal, onOpen }: { goal: Goal; onOpen: () => void }) {
    const { i18n } = useT(NS)

    return (
        <button
            type="button"
            onClick={onOpen}
            className="flex w-full flex-col gap-2.5 rounded-2xl border border-transparent bg-card p-[18px] text-left transition-colors hover:border-primary"
        >
            <div className="flex items-center justify-between gap-2">
                <GoalStatusBadge status={goal.status} />
                <span className="text-[15px] font-bold">{goal.progress}%</span>
            </div>
            <h3 className="text-base font-semibold leading-snug">{goal.title}</h3>
            {goal.description && <p className="line-clamp-2 text-muted-foreground">{goal.description}</p>}
            <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${goal.progress}%` }} />
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-[13px] text-muted-foreground">
                <span>
                    <GoalDue goal={goal} />
                </span>
                <span>{formatDate(goal.targetDate, dateLocale(i18n.language))}</span>
            </div>
        </button>
    )
}
