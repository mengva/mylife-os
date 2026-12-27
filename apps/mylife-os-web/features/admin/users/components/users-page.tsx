"use client"

import { type ReactNode, useContext, useState } from "react"
import { ChevronLeft, ChevronRight, UserPlus, Users } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { LoadError } from "@/components/common/load-error"
import { Loading } from "@/components/common/loading"
import { UserAuthContext } from "@/lib/auth/user-auth-context"
import { useCan } from "@/lib/auth/use-can"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { canManageRole } from "@workspace/shared/schema/auth"
import { useAdminUserActions, useAdminUsers } from "../hooks/use-admin-users"
import { ASSIGNABLE_ROLES, NS } from "../users.constants"
import type { AdminUsersFilters, PendingUserAction } from "../users.types"
import { EMPTY_FILTERS, fullName, hasFilters } from "../users.utils"
import { CreateUserDialog } from "./create-user-dialog"
import { UsersFiltersBar } from "./users-filters"
import { UsersForbidden } from "./users-forbidden"
import { UsersTable } from "./users-table"

export default function AdminUsersPage() {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const can = useCan()
  const session = useContext(UserAuthContext)
  const actor = { userId: session?.userId ?? "", role: session?.userRole ?? "" }
  const canRead = can("user:read")

  const [filters, setFilters] = useState<AdminUsersFilters>(EMPTY_FILTERS)
  const [page, setPage] = useState(1)
  const [pending, setPending] = useState<PendingUserAction | null>(null)
  const [creating, setCreating] = useState(false)
  const { users, meta, loading, fetching, error, refetch } = useAdminUsers(filters, page, canRead)
  const actions = useAdminUserActions()

  if (!canRead) return <UsersForbidden />

  // Roles this admin may give a new user: lower than their own (the server checks again)
  const creatableRoles = can("user:create") ? ASSIGNABLE_ROLES.filter((role) => canManageRole(actor.role, role)) : []

  const changeFilters = (next: AdminUsersFilters) => {
    setPage(1)
    setFilters(next)
  }

  const confirmPending = async () => {
    if (!pending) return
    if (pending.kind === "status") await actions.setStatus(pending.user.id, pending.isActive)
    else if (pending.kind === "role") await actions.setRole(pending.user.id, pending.role)
    else await actions.revokeSessions(pending.user.id)
    setPending(null)
  }

  const confirmCopy = (action: PendingUserAction) => {
    const name = fullName(action.user)
    if (action.kind === "status") {
      const key = action.isActive ? "activate" : "deactivate"
      return { key, title: t(`confirm.${key}.title`), description: t(`confirm.${key}.description`, { name }) }
    }
    if (action.kind === "role") {
      return {
        key: "role",
        title: t("confirm.role.title"),
        description: t("confirm.role.description", { name, role: t(`role.${action.role}`) }),
      }
    }
    return { key: "revoke", title: t("confirm.revoke.title"), description: t("confirm.revoke.description", { name }) }
  }
  const copy = pending ? confirmCopy(pending) : null
  const destructive = pending?.kind === "revoke" || (pending?.kind === "status" && !pending.isActive)

  let content: ReactNode
  if (loading) {
    content = <Loading />
  } else if (error) {
    content = <LoadError message={t("error.load")} onRetry={() => void refetch()} className="border-0 p-8" />
  } else if (users.length === 0) {
    content = (
      <p className="p-8 text-center text-muted-foreground">{hasFilters(filters) ? t("empty") : t("emptyAll")}</p>
    )
  } else {
    content = <UsersTable users={users} locale={locale} actor={actor} can={can} onAction={setPending} />
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Users className="size-6 text-primary" aria-hidden="true" />
            <h1 className="text-2xl font-semibold">{t("title")}</h1>
          </div>
          <p className="mt-1 text-muted-foreground">{t("subtitle")}</p>
        </div>
        {creatableRoles.length > 0 && (
          <Button onClick={() => setCreating(true)}>
            <UserPlus className="size-4" aria-hidden="true" />
            {t("create.open")}
          </Button>
        )}
      </header>

      <UsersFiltersBar filters={filters} onChange={changeFilters} />

      <section
        className={`overflow-hidden rounded-2xl border border-border bg-card text-card-foreground transition-opacity ${fetching && !loading ? "opacity-70" : ""
          }`}
        aria-busy={fetching}
      >
        {content}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border p-3 text-sm text-muted-foreground">
          <span>{meta ? t("count", { count: meta.totalCount }) : ""}</span>
          <div className="flex items-center gap-2">
            <span>{t("page", { page: meta?.currentPage ?? page, pages: meta?.pageCount ?? 1 })}</span>
            <Button
              variant="outline"
              size="icon"
              aria-label={t("previous")}
              disabled={!meta?.previousPage}
              onClick={() => setPage((current) => current - 1)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label={t("next")}
              disabled={!meta?.nextPage}
              onClick={() => setPage((current) => current + 1)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </footer>
      </section>

      {creatableRoles.length > 0 && (
        <CreateUserDialog
          open={creating}
          onOpenChange={setCreating}
          roles={creatableRoles}
          onSave={actions.create}
        />
      )}

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title={copy?.title ?? ""}
        description={copy?.description}
        confirmLabel={copy ? t(`confirm.${copy.key}.confirm`) : ""}
        cancelLabel={t("confirm.cancel")}
        variant={destructive ? "destructive" : "default"}
        isLoading={actions.isSaving}
        onConfirm={confirmPending}
      />
    </div>
  )
}
