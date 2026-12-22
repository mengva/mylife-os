"use client"

import { useT } from "next-i18next/client"
import { NS } from "../activities.constants"
import { categoryColor } from "../activities.utils"
import type { Activity, ActivityCategory } from "../activities.types"

interface Props {
  items: Activity[]
  categories: ActivityCategory[]
}

export function ActivitySummary({ items, categories }: Props) {
  const { t } = useT(NS)
  const done = items.filter((a) => a.isCompleted).length
  const pct = items.length ? Math.round((done / items.length) * 100) : 0

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-card p-5">
        <h2 className="mb-3 text-base font-semibold">{t("summary.title")}</h2>
        <div className="text-3xl font-semibold leading-none">{t("summary.progress", { done, total: items.length })}</div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
        </div>
      </section>

      <section className="rounded-2xl bg-card p-5">
        <h2 className="mb-3 text-base font-semibold">{t("summary.byCategory")}</h2>
        <ul className="space-y-1">
          {categories.map((c) => (
            <li key={c.id} className="flex items-center justify-between py-1.5">
              <span className="flex items-center gap-2">
                <span className="size-2.5 rounded-[3px]" style={{ background: categoryColor(c.color) }} />
                {c.name}
              </span>
              <b>{items.filter((a) => a.categoryId === c.id).length}</b>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
