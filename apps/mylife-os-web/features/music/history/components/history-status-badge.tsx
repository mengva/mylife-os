"use client"

import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { NS } from "../history.constants"
import type { HistoryEntry } from "../history.types"

// Badge colors use palette tokens only (they follow palette switching and light/dark mode).
const STATUS_CLASS: Record<HistoryEntry["status"], string> = {
  PLAYING: "bg-brand-soft text-primary",
  COMPLETED: "bg-income/15 text-income",
  SKIPPED: "bg-expense/15 text-expense",
  STOPPED: "bg-muted text-muted-foreground",
  PAUSED: "bg-wants/15 text-wants",
}

export function HistoryStatusBadge({ status }: { status: HistoryEntry["status"] }) {
  const { t } = useT(NS)
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        STATUS_CLASS[status],
      )}
    >
      {t(`status.${status}`)}
    </span>
  )
}
