"use client"

import { Search } from "lucide-react"
import { useT } from "next-i18next/client"
import { Input } from "@workspace/ui/components/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@workspace/ui/components/select"
import { NS } from "../activities.constants"
import { categoryColor } from "../activities.utils"
import type { ActivityCategory, StatusFilter } from "../activities.types"
import { cn } from "@workspace/ui/lib/utils"

interface Props {
  search: string
  onSearch: (v: string) => void
  status: StatusFilter
  onStatus: (v: StatusFilter) => void
  categories: ActivityCategory[]
  categoryId: string
  onCategory: (id: string) => void
}

export function ActivityFilters({ search, onSearch, status, onStatus, categories, categoryId, onCategory }: Props) {
  const { t } = useT(NS)
  const chip = "flex h-8 items-center gap-2 rounded-full border px-3.5 text-sm font-medium transition-colors"

  const statusItems = (["all", "pending", "done"] as const).map((value) => ({ value, label: t(`status.${value}`) }))

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative min-w-52 max-w-80 flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={search} onChange={(e) => onSearch(e.target.value)} placeholder={t("searchPlaceholder")} className="pl-9" />
      </div>

      <Select items={statusItems} value={status} onValueChange={(v) => onStatus(v as StatusFilter)}>
        <SelectTrigger className="w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {statusItems.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="flex w-full flex-wrap gap-2">
        <button type="button" onClick={() => onCategory("all")} className={cn(chip, categoryId === "all" ? "border-foreground bg-foreground text-background" : "bg-card hover:bg-muted")}>
          {t("allCategories")}
        </button>
        {categories.map((c) => (
          <button key={c.id} type="button" onClick={() => onCategory(c.id)} className={cn(chip, categoryId === c.id ? "border-foreground bg-foreground text-background" : "bg-card hover:bg-muted")}>
            <span className="size-2.5 rounded-full" style={{ background: categoryColor(c.color) }} />
            {c.name}
          </button>
        ))}
      </div>
    </div>
  )
}
