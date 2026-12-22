import { BookOpen, Music, Sprout, UserRound, Wallet } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { BACKUP_SECTIONS, type BackupSectionValue } from "@/server/packages/schema/settings"

// Namespace for this page's translations
export const NS = "settings/backup"

export const SECTIONS = BACKUP_SECTIONS

export const SECTION_ICON: Record<BackupSectionValue, LucideIcon> = {
  profile: UserRound,
  dailyLife: BookOpen,
  personalGrowth: Sprout,
  finance: Wallet,
  music: Music,
}
