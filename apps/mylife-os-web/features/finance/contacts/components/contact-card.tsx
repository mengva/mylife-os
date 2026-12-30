"use client"

import { Archive, ArchiveRestore, HandCoins, Mail, Pencil, Phone, Trash2 } from "lucide-react"
import Link from "next/link"
import { useT } from "next-i18next/client"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { debtsWithContactHref } from "@/lib/finance/finance-links"
import { COMMON_NS, NS } from "../contacts.constants"
import type { Contact } from "../contacts.types"
import { ContactAvatar } from "./contact-avatar"

interface Props {
  contact: Contact
  onEdit: () => void
  onToggleActive: () => void
  onDelete: () => void
  /** The link of the photo no longer works. */
  onPhotoExpired: () => void
}

export function ContactCard({ contact, onEdit, onToggleActive, onDelete, onPhotoExpired }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)

  return (
    <article
      className={cn(
        "flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 text-card-foreground",
        !contact.isActive && "opacity-70"
      )}
    >
      <div className="flex items-start gap-3">
        <ContactAvatar name={contact.name} imageUrl={contact.avatar?.url ?? null} onExpired={onPhotoExpired} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{contact.name}</h3>
          {contact.nickname && <p className="truncate text-sm text-muted-foreground">{contact.nickname}</p>}
          {contact.debtCount > 0 && (
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
              <HandCoins className="size-3" />
              {t("debts", { count: contact.debtCount })}
            </p>
          )}
        </div>
        {!contact.isActive && (
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{t("badge.archived")}</span>
        )}
      </div>

      {(contact.phone || contact.email) && (
        <div className="space-y-1 text-sm">
          {contact.phone && (
            <a
              href={`tel:${contact.phone}`}
              aria-label={t("call", { name: contact.name })}
              className="flex w-fit max-w-full items-center gap-2 text-muted-foreground hover:text-foreground"
            >
              <Phone className="size-3.5 shrink-0" />
              <span className="truncate tabular-nums">{contact.phone}</span>
            </a>
          )}
          {contact.email && (
            <a
              href={`mailto:${contact.email}`}
              aria-label={t("email", { name: contact.name })}
              className="flex w-fit max-w-full items-center gap-2 text-muted-foreground hover:text-foreground"
            >
              <Mail className="size-3.5 shrink-0" />
              <span className="truncate">{contact.email}</span>
            </a>
          )}
        </div>
      )}

      {contact.note && <p className="line-clamp-2 text-sm text-muted-foreground">{contact.note}</p>}

      <div className="mt-auto flex flex-wrap gap-1 border-t border-border pt-3">
        <Button size="sm" variant="ghost" onClick={onEdit}>
          <Pencil className="size-3.5" />
          {tc("actions.edit")}
        </Button>
        <Button size="sm" variant="ghost" onClick={onToggleActive}>
          {contact.isActive ? <Archive className="size-3.5" /> : <ArchiveRestore className="size-3.5" />}
          {contact.isActive ? tc("actions.archive") : tc("actions.restore")}
        </Button>
        {contact.debtCount > 0 && (
          <Link href={debtsWithContactHref(contact.id)} className={buttonVariants({ size: "sm", variant: "ghost" })}>
            <HandCoins className="size-3.5" />
            {t("viewDebts")}
          </Link>
        )}
        <Button size="sm" variant="ghost" className="ml-auto text-destructive hover:text-destructive" onClick={onDelete}>
          <Trash2 className="size-3.5" />
          <span className="sr-only">{tc("actions.delete")}</span>
        </Button>
      </div>
    </article>
  )
}
