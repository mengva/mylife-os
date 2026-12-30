"use client"

import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import type { AudioKind } from "@workspace/shared/schema/music"

// Badge colors use palette tokens only (they follow palette switching and light/dark mode).
// Pale colors of a card, also on a highlighted row, where the text would be too weak on a see-through one.
const KIND_CLASS: Record<AudioKind, string> = {
  DEMO: "bg-[color-mix(in_srgb,var(--p-wants)_15%,var(--p-surface))] text-wants",
  RECORDING: "bg-[color-mix(in_srgb,var(--p-expense)_15%,var(--p-surface))] text-expense",
  MASTER: "bg-brand-soft text-primary",
  INSTRUMENTAL: "bg-[color-mix(in_srgb,var(--p-needs)_15%,var(--p-surface))] text-needs",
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
