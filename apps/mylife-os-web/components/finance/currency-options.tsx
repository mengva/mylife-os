"use client"

import { useT } from "next-i18next/client"
import { NativeSelectOption } from "@workspace/ui/components/native-select"
import { CURRENCY_CODES, isOfferedCurrency } from "@workspace/shared/schema/finance"

/** Holds the currency names ("currency.<code>"), shared with the preferences page. */
const CURRENCY_NS = "settings/preferences"

/** The options of a currency <NativeSelect>. A row saved with a code outside the list keeps it (`saved`). */
export function CurrencyOptions({ saved }: { saved?: string }) {
  const { t } = useT(CURRENCY_NS)
  return (
    <>
      {saved && !isOfferedCurrency(saved) && <NativeSelectOption value={saved}>{saved}</NativeSelectOption>}
      {CURRENCY_CODES.map((code) => (
        <NativeSelectOption key={code} value={code}>
          {t(`currency.${code}`)}
        </NativeSelectOption>
      ))}
    </>
  )
}
