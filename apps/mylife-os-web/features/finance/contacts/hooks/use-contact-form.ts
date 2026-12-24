"use client"

import { useMemo } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import {
  getFinanceContactsValidation,
  type ZodValidationCreateContact,
  type ZodValidationCreateContactInput,
} from "@workspace/shared/schema/finance"
import type { Locale } from "@workspace/shared/locale/common"
import type { Contact } from "../contacts.types"

export const EMPTY_CONTACT: ZodValidationCreateContactInput = { name: "", nickname: "", phone: "", email: "", note: "" }

/** Values of a saved contact, for editing (no value = empty box). */
export const toContactFormValues = (contact: Contact): ZodValidationCreateContactInput => ({
  name: contact.name,
  nickname: contact.nickname ?? "",
  phone: contact.phone ?? "",
  email: contact.email ?? "",
  note: contact.note ?? "",
})

/** Contact editor validated with the shared schema (the same one the server uses). */
export function useContactForm(locale: Locale) {
  const schema = useMemo(() => getFinanceContactsValidation(locale).zodValidationCreateContact, [locale])
  return useForm<ZodValidationCreateContactInput, unknown, ZodValidationCreateContact>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_CONTACT,
  })
}
