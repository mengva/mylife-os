"use client"

import { Search, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@workspace/ui/components/select"
import { ACTIONS, ALL, NS } from "../activity-history.constants"
import type { ActivityHistoryFilters, AuditAction } from "../activity-history.types"
import { EMPTY_FILTERS, entityName, hasFilters } from "../activity-history.utils"

interface Props {
  filters: ActivityHistoryFilters
  entities: string[]
  rangeInvalid: boolean
  onChange: (filters: ActivityHistoryFilters) => void
}

export function ActivityHistoryFiltersBar({ filters, entities, rangeInvalid, onChange }: Props) {
  const { t } = useT(NS)
  const set = (patch: Partial<ActivityHistoryFilters>) => onChange({ ...filters, ...patch })

  const actionItems = [
    { value: ALL, label: t("filters.allActions") },
    ...ACTIONS.map((value) => ({ value, label: t(`action.${value}`) })),
  ]
  const entityItems = [
    { value: ALL, label: t("filters.allEntities") },
    ...entities.map((value) => ({ value, label: entityName(value, t) })),
  ]

  return (
    <section
      className="grid gap-3 rounded-2xl border border-border bg-card p-4 md:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))_auto]"
      aria-label={t("filters.label")}
    >
      <label className="relative">
        <span className="sr-only">{t("filters.search")}</span>
        <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" aria-hidden="true" />
        <Input
          className="pl-9"
          placeholder={t("filters.search")}
          value={filters.search}
          onChange={(event) => set({ search: event.target.value })}
        />
      </label>

      <Select
        items={actionItems}
        value={filters.action || ALL}
        onValueChange={(value) => set({ action: !value || value === ALL ? "" : (value as AuditAction) })}
      >
        <SelectTrigger className="w-full" aria-label={t("filters.action")}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {actionItems.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        items={entityItems}
        value={filters.entity || ALL}
        onValueChange={(value) => set({ entity: !value || value === ALL ? "" : value })}
      >
        <SelectTrigger className="w-full" aria-label={t("filters.entity")}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {entityItems.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <label>
        <span className="sr-only">{t("filters.from")}</span>
        <Input
          type="date"
          aria-label={t("filters.from")}
          value={filters.from}
          max={filters.to || undefined}
          onChange={(event) => set({ from: event.target.value })}
        />
      </label>

      <label>
        <span className="sr-only">{t("filters.to")}</span>
        <Input
          type="date"
          aria-label={t("filters.to")}
          aria-invalid={rangeInvalid ? true : undefined}
          aria-describedby={rangeInvalid ? "activity-range-error" : undefined}
          value={filters.to}
          min={filters.from || undefined}
          onChange={(event) => set({ to: event.target.value })}
        />
      </label>

      <Button
        type="button"
        variant="ghost"
        onClick={() => onChange(EMPTY_FILTERS)}
        disabled={!hasFilters(filters)}
        className="justify-self-start"
      >
        <X className="size-4" />
        {t("filters.clear")}
      </Button>

      {rangeInvalid && (
        <p id="activity-range-error" role="alert" className="text-sm text-destructive md:col-span-full">
          {t("error.range")}
        </p>
      )}
    </section>
  )
}
