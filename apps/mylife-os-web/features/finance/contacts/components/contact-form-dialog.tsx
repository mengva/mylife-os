"use client"

import { useEffect, useState } from "react"
import { Check, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import {
  CONTACT_NAME_MAX_LENGTH,
  CONTACT_NICKNAME_MAX_LENGTH,
  type ZodValidationCreateContact,
} from "@workspace/shared/schema/finance"
import { FormField } from "@/components/common/form-field"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { COMMON_NS, NS } from "../contacts.constants"
import type { Contact, PhotoChange } from "../contacts.types"
import { EMPTY_CONTACT, toContactFormValues, useContactForm } from "../hooks/use-contact-form"
import { KEEP_PHOTO, useContactPhoto } from "../hooks/use-contact-photo"
import { ContactPhotoField } from "./contact-photo-field"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The contact to edit, or null for a new one. */
  contact: Contact | null
  /** Saves the contact and returns it (its id is needed for the photo). */
  onSave: (values: ZodValidationCreateContact) => Promise<{ id: string }>
}

/** Add or edit a contact: photo, name, nickname, phone, email and note. */
export function ContactFormDialog({ open, onOpenChange, contact, onSave }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const locale = useAppLocale()
  const form = useContactForm(locale)
  const applyPhoto = useContactPhoto()
  const [photo, setPhoto] = useState<PhotoChange>(KEEP_PHOTO)
  const [photoError, setPhotoError] = useState<string | null>(null)
  // A new session (opened, or another contact): the photo starts unchanged. Set while rendering,
  // as React recommends for state that follows props, instead of in an effect.
  const [session, setSession] = useState({ open, contact })
  if (session.open !== open || session.contact !== contact) {
    setSession({ open, contact })
    setPhoto(KEEP_PHOTO)
    setPhotoError(null)
  }
  const { errors, isSubmitting } = form.formState
  const name = form.watch("name") ?? ""

  // Fill the fields each time the dialog opens or gets another contact.
  useEffect(() => {
    if (open) form.reset(contact ? toContactFormValues(contact) : EMPTY_CONTACT)
  }, [open, contact, form])

  const submit = form.handleSubmit(async (values) => {
    let saved: { id: string }
    try {
      saved = await onSave(values)
    } catch {
      // The error toast is already shown; keep the dialog open with what the user typed.
      return
    }
    try {
      await applyPhoto(saved.id, photo)
    } catch {
      // The contact itself is saved (a second save would say the name is taken); the toast says the photo failed.
    }
    onOpenChange(false)
  })

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{contact ? t("form.editTitle") : t("form.newTitle")}</DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} noValidate className="space-y-4">
          <ContactPhotoField
            name={name}
            savedUrl={contact?.avatar?.url ?? null}
            change={photo}
            onChange={setPhoto}
            error={photoError}
            onError={setPhotoError}
            disabled={isSubmitting}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="contact-name" required label={t("form.name")} error={errors.name?.message}>
              <Input
                id="contact-name"
                placeholder={t("form.namePlaceholder")}
                maxLength={CONTACT_NAME_MAX_LENGTH}
                aria-invalid={Boolean(errors.name)}
                {...form.register("name")}
              />
            </FormField>
            <FormField id="contact-nickname" label={t("form.nickname")} error={errors.nickname?.message}>
              <Input
                id="contact-nickname"
                maxLength={CONTACT_NICKNAME_MAX_LENGTH}
                aria-invalid={Boolean(errors.nickname)}
                {...form.register("nickname")}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="contact-phone" label={t("form.phone")} error={errors.phone?.message} hint={t("form.phoneHint")}>
              <Input
                id="contact-phone"
                type="tel"
                inputMode="tel"
                autoComplete="off"
                aria-invalid={Boolean(errors.phone)}
                {...form.register("phone")}
              />
            </FormField>
            <FormField id="contact-email" label={t("form.email")} error={errors.email?.message}>
              <Input
                id="contact-email"
                type="email"
                inputMode="email"
                autoComplete="off"
                aria-invalid={Boolean(errors.email)}
                {...form.register("email")}
              />
            </FormField>
          </div>

          <FormField id="contact-note" label={t("form.note")} error={errors.note?.message}>
            <Textarea id="contact-note" rows={3} aria-invalid={Boolean(errors.note)} {...form.register("note")} />
          </FormField>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              <X className="size-4" />
              {tc("actions.cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              <Check className="size-4" />
              {tc("actions.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
