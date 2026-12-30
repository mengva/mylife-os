"use client"

import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { NS } from "../history.constants"
import type { HistoryEntry } from "../history.types"

// Badge colors use palette tokens only (they follow palette switching and light/dark mode).
// Pale colors of a card, also on a highlighted row, where the text would be too weak on a see-through one.
const STATUS_CLASS: Record<HistoryEntry["status"], string> = {
  PLAYING: "bg-brand-soft text-primary",
  COMPLETED: "bg-[color-mix(in_srgb,var(--p-income)_15%,var(--p-surface))] text-income",
  SKIPPED: "bg-[color-mix(in_srgb,var(--p-expense)_15%,var(--p-surface))] text-expense",
  STOPPED: "bg-muted text-muted-foreground",
  PAUSED: "bg-[color-mix(in_srgb,var(--p-wants)_15%,var(--p-surface))] text-wants",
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
