"use client"

import { useT } from "next-i18next/client"
import { NS, STATUS_STYLE } from "../goals.constants"
import type { GoalStatus } from "../goals.types"
import { cn } from "@workspace/ui/lib/utils"

export function GoalStatusBadge({ status }: { status: GoalStatus }) {
    const { t } = useT(NS)
    return (
        <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", STATUS_STYLE[status])}>
            {t(`status.${status}`)}
        </span>
    )
}
