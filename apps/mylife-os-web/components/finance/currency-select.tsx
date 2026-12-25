"use client"

import { useT } from "next-i18next/client"
import { NativeSelect } from "@workspace/ui/components/native-select"
import { CurrencyOptions } from "./currency-options"

interface Props {
  value: string
  onChange: (currencyCode: string) => void
  /** Currencies of older accounts, offered besides the usual ones. */
  saved?: string[]
}

/** Chooses the currency a page shows: amounts in different currencies are never added together. */
export function CurrencySelect({ value, onChange, saved }: Props) {
  const { t } = useT("finance/common")
  return (
    <NativeSelect aria-label={t("fields.currency")} value={value} onChange={(event) => onChange(event.target.value)}>
      <CurrencyOptions saved={saved} />
    </NativeSelect>
  )
}
