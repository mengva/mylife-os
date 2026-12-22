"use client"

import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import type { AudioKind } from "@/server/packages/schema/music"

// Badge colors use palette tokens only (they follow palette switching and light/dark mode).
const KIND_CLASS: Record<AudioKind, string> = {
  DEMO: "bg-wants/15 text-wants",
  RECORDING: "bg-expense/15 text-expense",
  MASTER: "bg-brand-soft text-primary",
  INSTRUMENTAL: "bg-needs/15 text-needs",
}

export function AudioKindBadge({ kind, className }: { kind: AudioKind; className?: string }) {
  const { t } = useT("music/common")
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold",
        KIND_CLASS[kind],
        className,
      )}
    >
      {t(`kinds.${kind}`)}
    </span>
  )
}
