"use client"

import { useState } from "react"
import { BookUser, Plus } from "lucide-react"
import { useT } from "next-i18next/client"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { Input } from "@workspace/ui/components/input"
import { Loading } from "@/components/common/loading"
import { EmptyState } from "@/components/common/empty-state"
import { PageHeader } from "@/components/common/page-header"
import { COMMON_NS, CONTACTS_PAGE_SIZE, NS, SEARCH_DEBOUNCE_MS } from "../contacts.constants"
import type { Contact } from "../contacts.types"
import { useContacts } from "../hooks/use-contacts"
import { ContactCard } from "./contact-card"
import { ContactFormDialog } from "./contact-form-dialog"

export default function ContactsPage() {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)

  const [search, setSearch] = useState("")
  const [includeInactive, setIncludeInactive] = useState(false)
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Contact | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Contact | null>(null)
  const debouncedSearch = useDebouncedValue(search, SEARCH_DEBOUNCE_MS)

  const { contacts, total, isLoading, isError, refetch, create, update, remove } = useContacts(
    { search: debouncedSearch, includeInactive },
    page
  )
  const pages = Math.max(1, Math.ceil(total / CONTACTS_PAGE_SIZE))
  // The last contact of the last page was deleted or archived: show the page before it.
  if (page > pages && !isLoading) setPage(pages)

  const openNew = () => {
    setEditing(null)
    setFormOpen(true)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button onClick={openNew}>
            <Plus className="size-4" />
            {t("newContact")}
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Input
          type="search"
          className="w-full sm:max-w-sm"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
          placeholder={t("search")}
          aria-label={t("search")}
        />
        <label className="flex w-fit items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={includeInactive}
            onChange={(e) => {
              setIncludeInactive(e.target.checked)
              setPage(1)
            }}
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
        <div className="space-y-4">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-4">
            {contacts.length === 0 ? (
              <EmptyState
                icon={BookUser}
                title={debouncedSearch.trim() ? t("emptySearch") : t("empty")}
                action={
                  !debouncedSearch.trim() && (
                    <Button onClick={openNew}>
                      <Plus className="size-4" />
                      {t("newContact")}
                    </Button>
                  )
                }
              />
            ) : (
              contacts.map((contact) => (
                <ContactCard
                  key={contact.id}
                  contact={contact}
                  onEdit={() => {
                    setEditing(contact)
                    setFormOpen(true)
                  }}
                  onToggleActive={() => update({ contactId: contact.id, isActive: !contact.isActive }).catch(() => undefined)}
                  onDelete={() => setPendingDelete(contact)}
                  onPhotoExpired={refetch}
                />
              ))
            )}
          </div>

          {pages > 1 && (
            <div className="flex items-center justify-end gap-2 text-sm">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                {tc("pagination.previous")}
              </Button>
              <span className="text-muted-foreground">{tc("pagination.page", { page, pages })}</span>
              <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                {tc("pagination.next")}
              </Button>
            </div>
          )}
        </div>
      )}

      <ContactFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        contact={editing}
        onSave={async (values) =>
          (editing ? await update({ contactId: editing.id, ...values }) : await create(values)).data
        }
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
