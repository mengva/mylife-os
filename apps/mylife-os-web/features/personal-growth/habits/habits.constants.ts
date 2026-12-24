import {
  BookOpen,
  Droplets,
  Dumbbell,
  Footprints,
  Languages,
  Moon,
  Music,
  PenTool,
  Repeat,
  type LucideIcon,
} from "lucide-react"
import type { HabitIcon } from "@workspace/shared/schema/personal-growth"

// Translation namespace (file path under locales/<locale>/)
export const NS = "personal-growth/habits"

/** Lucide icon for each stored habit icon key. */
export const HABIT_ICON_COMPONENT: Record<HabitIcon, LucideIcon> = {
  footprints: Footprints,
  "pen-tool": PenTool,
  "book-open": BookOpen,
  dumbbell: Dumbbell,
  languages: Languages,
  droplets: Droplets,
  music: Music,
  moon: Moon,
  repeat: Repeat,
}
