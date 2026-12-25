// Pure helpers of the finance accounts feature.

const VISIBLE_DIGITS = 4

/** "0101234567" -> "•••• 4567". */
export function maskAccountNumber(accountNumber: string): string {
  return `•••• ${accountNumber.slice(-VISIBLE_DIGITS)}`
}

/** "BCEL One · Savings"; only the name when the account has no channel. */
export function joinAccountLabel(channel: string | null, name: string): string {
  return channel ? `${channel} · ${name}` : name
}
