"use client"

import { useT } from "next-i18next/client"
import { NativeSelectOption } from "@workspace/ui/components/native-select"
import { CURRENCY_CODES, isOfferedCurrency } from "@workspace/shared/schema/finance"

/** Holds the currency names ("currency.<code>"), shared with the preferences page. */
const CURRENCY_NS = "settings/preferences"

/** The options of a currency <NativeSelect>. Codes outside the list are offered only when they were saved before (`saved`). */
export function CurrencyOptions({ saved = [] }: { saved?: string | string[] }) {
  const { t } = useT(CURRENCY_NS)
  return (
    <>
      {[saved].flat().filter((code) => code && !isOfferedCurrency(code)).map((code) => (
        <NativeSelectOption key={code} value={code}>
          {code}
        </NativeSelectOption>
      ))}
      {CURRENCY_CODES.map((code) => (
        <NativeSelectOption key={code} value={code}>
          {t(`currency.${code}`)}
        </NativeSelectOption>
      ))}
    </>
  )
}
