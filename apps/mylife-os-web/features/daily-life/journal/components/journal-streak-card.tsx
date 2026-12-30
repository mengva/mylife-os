"use client"

import React, { useMemo } from "react"
import { Flame } from "lucide-react"
import { useT } from "next-i18next/client"
import { NS } from "../journal.constants"
import { addDays } from "@/lib/dates/dates"
import { JournalEntry } from "../journal.types"

interface JournalStreakCardProps {
  entries: Record<string, JournalEntry>
  today: string
}

export function JournalStreakCard({ entries, today }: JournalStreakCardProps) {
  const { t } = useT(NS)

  const streakCount = useMemo(() => {
    let day = entries[today] ? today : addDays(today, -1)
    let count = 0
    while (entries[day]) {
      count += 1
      day = addDays(day, -1)
    }
    return count
  }, [entries, today])

  return (
    <section className="rounded-[18px] border border-[var(--p-line)] bg-[var(--p-surface)] p-5 text-[var(--p-ink)]">
      <div className="flex items-center gap-3">
        <div className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-[var(--p-accent2-soft)] text-[var(--p-accent2-text)]">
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
