import { currencyDecimals } from "@workspace/shared/schema/finance"

/** Props of an <Input> for an amount: whole numbers for kip, cents for the other currencies. */
export function moneyInputProps(currencyCode: string) {
  const decimals = currencyDecimals(currencyCode)
  return {
    type: "number",
    inputMode: decimals === 0 ? "numeric" : "decimal",
    step: decimals === 0 ? 1 : 1 / 10 ** decimals,
  } as const
}

/**
 * `setValueAs` for an amount: an empty field is `undefined`, "not entered", so the form says that it is needed.
 * With `valueAsNumber` it would be NaN, and the form would say "must be a number".
 * Not where the shared schema gives a missing amount a meaning of its own: `recurring-record-dialog.tsx`.
 */
export const toOptionalAmount = (value: unknown): number | undefined =>
  value === "" || value == null ? undefined : Number(value)
