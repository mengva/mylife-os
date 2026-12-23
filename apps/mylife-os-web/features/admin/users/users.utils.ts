import type { Locale } from "@/server/packages/locale/common"
import type { AdminUser, AdminUsersFilters, UserRole } from "./users.types"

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
  new Intl.DateTimeFormat(locale === "lo" ? "lo-LA" : "en-US", { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(iso)
  )
