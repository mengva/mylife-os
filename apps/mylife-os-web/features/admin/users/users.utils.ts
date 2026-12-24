import type { Locale } from "@workspace/shared/locale/common"
import { GENERATED_PASSWORD_LENGTH } from "./users.constants"
import type { AdminUser, AdminUsersFilters, UserRole } from "./users.types"
import { createDateFormat } from "@/lib/i18n/intl-format"

// Look-alike characters (0/O, 1/l/I) are left out so the password is easy to read out and type.
const PASSWORD_LOWER = "abcdefghijkmnpqrstuvwxyz"
const PASSWORD_UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ"
const PASSWORD_DIGITS = "23456789"
const PASSWORD_SYMBOLS = "@$!%*?&"
const PASSWORD_ALL = PASSWORD_LOWER + PASSWORD_UPPER + PASSWORD_DIGITS + PASSWORD_SYMBOLS

/** Unbiased random integer in [0, max) from the browser's secure random source. */
const secureRandomIndex = (max: number): number => {
  const limit = Math.floor(0x1_0000_0000 / max) * max
  const buffer = new Uint32Array(1)
  let value: number
  do {
    crypto.getRandomValues(buffer)
    value = buffer[0]!
  } while (value >= limit)
  return value % max
}

const pick = (chars: string) => chars[secureRandomIndex(chars.length)]!

/**
 * Random password for a new user: at least one lowercase letter, uppercase letter, number and
 * symbol, in random order. Uses crypto.getRandomValues (never Math.random).
 */
export const generatePassword = (length: number = GENERATED_PASSWORD_LENGTH): string => {
  const chars = [pick(PASSWORD_LOWER), pick(PASSWORD_UPPER), pick(PASSWORD_DIGITS), pick(PASSWORD_SYMBOLS)]
  while (chars.length < length) chars.push(pick(PASSWORD_ALL))

  // Fisher-Yates shuffle, so the required characters are not always first
  for (let i = chars.length - 1; i > 0; i--) {
    const j = secureRandomIndex(i + 1)
    ;[chars[i], chars[j]] = [chars[j]!, chars[i]!]
  }
  return chars.join("")
}

export const EMPTY_FILTERS: AdminUsersFilters = { search: "", role: "", status: "" }

export const hasFilters = (filters: AdminUsersFilters) => Object.values(filters).some((value) => value !== "")

export const roleVariant = (role: UserRole) => {
  switch (role) {
    case "SUPER_ADMIN":
      return "default" as const
    case "ADMIN":
      return "secondary" as const
    default:
      return "outline" as const
  }
}

export const fullName = (user: Pick<AdminUser, "firstName" | "lastName">) =>
  `${user.firstName} ${user.lastName}`.trim()

export const formatDateTime = (iso: string, locale: Locale) =>
  createDateFormat(locale === "lo" ? "lo-LA" : "en-US", { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(iso)
  )
