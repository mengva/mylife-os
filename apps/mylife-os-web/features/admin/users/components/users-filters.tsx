"use client"

import { Search, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@workspace/ui/components/select"
import { ALL, NS, ROLES, STATUSES } from "../users.constants"
import type { AdminUsersFilters, UserRole, UserStatus } from "../users.types"
import { EMPTY_FILTERS, hasFilters } from "../users.utils"

interface Props {
  filters: AdminUsersFilters
  onChange: (filters: AdminUsersFilters) => void
}

export function UsersFiltersBar({ filters, onChange }: Props) {
  const { t } = useT(NS)
  const set = (patch: Partial<AdminUsersFilters>) => onChange({ ...filters, ...patch })

  const roleItems = [
    { value: ALL, label: t("filters.allRoles") },
    ...ROLES.map((value) => ({ value, label: t(`role.${value}`) })),
  ]
  const statusItems = [
    { value: ALL, label: t("filters.allStatuses") },
    ...STATUSES.map((value) => ({ value, label: t(`status.${value}`) })),
  ]

  return (
    <section
      className="grid gap-3 rounded-2xl border border-border bg-card p-4 md:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))_auto]"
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
        items={roleItems}
        value={filters.role || ALL}
        onValueChange={(value) => set({ role: !value || value === ALL ? "" : (value as UserRole) })}
      >
        <SelectTrigger className="w-full" aria-label={t("filters.role")}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {roleItems.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        items={statusItems}
        value={filters.status || ALL}
        onValueChange={(value) => set({ status: !value || value === ALL ? "" : (value as UserStatus) })}
      >
        <SelectTrigger className="w-full" aria-label={t("filters.status")}>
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

      <Button variant="outline" disabled={!hasFilters(filters)} onClick={() => onChange(EMPTY_FILTERS)}>
        <X className="size-4" aria-hidden="true" />
        {t("filters.clear")}
      </Button>
    </section>
  )
}
