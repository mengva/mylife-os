import {
  BarChart3,
  CalendarDays,
  Images,
  Languages,
  MessagesSquare,
  Music,
  Palette,
  ShieldCheck,
  Sprout,
  Wallet,
  type LucideIcon,
} from "lucide-react"

/** Translation namespace: locales/<locale>/marketing/landing.json */
export const NS = "marketing/landing"

export const LANDING_SECTION_IDS = {
  features: "features",
  faq: "faq",
} as const

export const SIGN_IN_PATH = "/login"

/** Keys under `features.*` in the namespace, in display order. */
export const LANDING_MODULES = [
  { key: "finance", icon: Wallet },
  { key: "dailyLife", icon: CalendarDays },
  { key: "personalGrowth", icon: Sprout },
  { key: "music", icon: Music },
  { key: "gallery", icon: Images },
  { key: "chat", icon: MessagesSquare },
] as const satisfies ReadonlyArray<{ key: string; icon: LucideIcon }>

export const LANDING_REPORTS_ICON: LucideIcon = BarChart3

/** Keys under `highlights.*`, in display order. */
export const LANDING_HIGHLIGHTS = [
  { key: "bilingual", icon: Languages },
  { key: "secure", icon: ShieldCheck },
  { key: "personal", icon: Palette },
] as const satisfies ReadonlyArray<{ key: string; icon: LucideIcon }>
