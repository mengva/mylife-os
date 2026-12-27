"use client"

import { Search } from "lucide-react"
import { useT } from "next-i18next/client"
import { Input } from "@workspace/ui/components/input"
import { NS, STATUSES } from "../goals.constants"
import type { GoalFilter } from "../goals.types"
import { cn } from "@workspace/ui/lib/utils"

interface Props {
    filter: GoalFilter
    onFilter: (f: GoalFilter) => void
    counts: Record<GoalFilter, number>
    search: string
    onSearch: (v: string) => void
}

export function GoalFilters({ filter, onFilter, counts, search, onSearch }: Props) {
    const { t } = useT(NS)
    const filters: GoalFilter[] = ["ALL", ...STATUSES]

    return (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="flex gap-1.5 overflow-x-auto sm:flex-1">
                {filters.map((f) => (
                    <button
                        key={f}
                        type="button"
                        aria-pressed={filter === f}
                        onClick={() => onFilter(f)}
                        className={cn(
                            "h-9 whitespace-nowrap rounded-full border px-3.5 text-sm font-medium transition-colors",
                            filter === f ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-muted"
                        )}
                    >
                        {f === "ALL" ? t("filter.all") : t(`status.${f}`)} · {counts[f]}
                    </button>
                ))}
            </div>

            <div className="relative min-w-52">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={search} onChange={(e) => onSearch(e.target.value)} placeholder={t("searchPlaceholder")} className="h-9 pl-9" />
            </div>
        </div>
    )
}
