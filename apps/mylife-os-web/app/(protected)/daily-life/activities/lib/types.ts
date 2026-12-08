export interface ActivityCategory {
  id: string
  name: string
  icon: string | null
  color: string | null
  sortOrder: number
  isActive: boolean
}

export interface Activity {
  id: string
  categoryId: string | null
  title: string
  description: string | null
  location: string | null
  startAt: string
  endAt: string | null
  isAllDay: boolean
  isCompleted: boolean
}

export interface ActivityInput {
  title: string
  categoryId: string | null
  description: string | null
  location: string | null
  startAt: string
  endAt: string | null
  isAllDay: boolean
}

export type StatusFilter = "all" | "pending" | "done"
