"use client"

import { Archive, ArchiveRestore, Pencil, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { BUCKET_COLOR_CLASS, categoryColorClass } from "@/components/finance/category-color"
import { COMMON_NS, DEFAULT_CATEGORY_ICON, NS } from "../categories.constants"
import type { FinanceCategory } from "../categories.types"

interface Props {
  category: FinanceCategory
  onEdit: () => void
  onToggleActive: () => void
  onDelete: () => void
}

export function CategoryCard({ category, onEdit, onToggleActive, onDelete }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)

  return (
    <article
      className={cn(
        "flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 text-card-foreground",
        !category.isActive && "opacity-70"
      )}
    >
      <div className={cn("grid size-11 shrink-0 place-items-center rounded-xl text-xl", categoryColorClass(category.color).soft)}>
        {category.icon || DEFAULT_CATEGORY_ICON}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-semibold">{category.name}</h3>
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
          {category.bucket && (
            <span className={cn("rounded-full px-2 py-0.5 font-medium", BUCKET_COLOR_CLASS[category.bucket].soft)}>
              {tc(`bucket.${category.bucket}`)}
            </span>
          )}
          {!category.isActive && (
            <span className="rounded-full bg-muted px-2 py-0.5 font-medium text-muted-foreground">{t("archived")}</span>
          )}
          <span className="text-muted-foreground">{t("transactionCount", { count: category.transactionCount })}</span>
        </div>
      </div>
      <div className="flex shrink-0 gap-0.5">
        <Button size="icon-sm" variant="ghost" onClick={onEdit} title={tc("actions.edit")}>
          <Pencil className="size-3.5" />
          <span className="sr-only">{tc("actions.edit")}</span>
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          onClick={onToggleActive}
          title={category.isActive ? tc("actions.archive") : tc("actions.restore")}
        >
          {category.isActive ? <Archive className="size-3.5" /> : <ArchiveRestore className="size-3.5" />}
          <span className="sr-only">{category.isActive ? tc("actions.archive") : tc("actions.restore")}</span>
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          className="text-destructive hover:text-destructive"
          onClick={onDelete}
          title={tc("actions.delete")}
        >
          <Trash2 className="size-3.5" />
          <span className="sr-only">{tc("actions.delete")}</span>
        </Button>
      </div>
    </article>
  )
}
