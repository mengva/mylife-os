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
