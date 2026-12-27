"use client"

import { useMemo, useState } from "react"
import { Plus, Tags } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { cn } from "@workspace/ui/lib/utils"
import { CATEGORY_TYPES, type CategoryType } from "@workspace/shared/schema/finance"
import { Loading } from "@/components/common/loading"
import { FinanceEmptyState } from "@/components/finance/finance-empty-state"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { useCategories } from "../hooks/use-categories"
import { COMMON_NS, NS } from "../categories.constants"
import type { FinanceCategory } from "../categories.types"
import { CategoryCard } from "./category-card"
import { CategoryFormDialog } from "./category-form-dialog"

export default function CategoriesPage() {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)

  const [type, setType] = useState<CategoryType>("EXPENSE")
  const [showArchived, setShowArchived] = useState(false)
  const [search, setSearch] = useState("")
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<FinanceCategory | null>(null)
  const [pendingDelete, setPendingDelete] = useState<FinanceCategory | null>(null)

  const { categories, isLoading, isError, refetch, create, update, remove } = useCategories({
    type,
    includeInactive: showArchived,
  })

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return q ? categories.filter((c) => c.name.toLowerCase().includes(q)) : categories
  }, [categories, search])

  const openNew = () => {
    setEditing(null)
    setFormOpen(true)
  }

  return (
    <div className="space-y-5">
      <FinancePageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button onClick={openNew}>
            <Plus className="size-4" />
            {t("newCategory")}
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" className="inline-flex rounded-xl bg-muted p-1">
          {CATEGORY_TYPES.map((value) => (
            <button
              key={value}
              role="tab"
              type="button"
              aria-selected={type === value}
              onClick={() => setType(value)}
              className={cn(
                "rounded-lg px-4 py-1.5 text-sm font-medium transition-colors",
                type === value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tc(`transactionType.${value}`)}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("searchPlaceholder")}
          className="h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-auto sm:max-w-xs sm:flex-1"
        />
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
          />
          {t("showArchived")}
        </label>
      </div>

      {isError ? (
        <div className="rounded-2xl bg-card p-6 text-center">
          <p className="mb-3 text-sm text-destructive">{tc("loadError")}</p>
          <Button variant="outline" onClick={() => refetch()}>
            {tc("actions.retry")}
          </Button>
        </div>
      ) : isLoading ? (
        <Loading />
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-3">
          {visible.length === 0 ? (
            <FinanceEmptyState icon={Tags} title={t("empty")} />
          ) : (
            visible.map((category) => (
              <CategoryCard
                key={category.id}
                category={category}
                onEdit={() => {
                  setEditing(category)
                  setFormOpen(true)
                }}
                onToggleActive={() =>
                  update({ categoryId: category.id, isActive: !category.isActive }).catch(() => undefined)
                }
                onDelete={() => setPendingDelete(category)}
              />
            ))
          )}
        </div>
      )}

      <CategoryFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        category={editing}
        defaultType={type}
        onSave={(values) => (editing ? update({ categoryId: editing.id, ...values }) : create(values))}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={t("deleteTitle", { name: pendingDelete?.name ?? "" })}
        description={t("deleteDescription")}
        confirmLabel={tc("actions.delete")}
        cancelLabel={tc("actions.cancel")}
        variant="destructive"
        onConfirm={async () => {
          if (pendingDelete) await remove(pendingDelete.id).catch(() => undefined)
        }}
      />
    </div>
  )
}
