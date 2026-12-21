"use client"

import React, { useMemo } from "react"
import { Flame } from "lucide-react"
import { useT } from "next-i18next/client"
import { NS } from "../journal.constants"
import { iso, parseDate } from "../data/mood-catalog"
import { JournalEntry } from "../journal.types"

interface JournalStreakCardProps {
  entries: Record<string, JournalEntry>
  today: string
}

export function JournalStreakCard({ entries, today }: JournalStreakCardProps) {
  const { t } = useT(NS)

  const streakCount = useMemo(() => {
    let d = parseDate(today)
    if (!d) return;
    let count = 0
    if (!entries[iso(d)]) d.setDate(d.getDate() - 1)
    while (entries[iso(d)]) {
      count += 1
      d.setDate(d.getDate() - 1)
    }
    return count
  }, [entries, today])

  return (
    <section className="rounded-[18px] border border-[var(--p-line)] bg-[var(--p-surface)] p-5 text-[var(--p-ink)]">
      <div className="flex items-center gap-3">
        <div className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-[var(--p-accent2-soft)] text-[var(--p-accent2)]">
          <Flame className="size-6" />
        </div>
        <div>
          <p className="font-display text-lg font-bold leading-[1.1]">{streakCount}</p>
          <p className="text-xs text-[var(--p-muted)]">{t("journal.streak")}</p>
        </div>
      </div>
    </section>
  )
}
