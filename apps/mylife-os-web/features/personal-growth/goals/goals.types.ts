export type GoalStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED"

export interface GoalProgressLog {
    id: string
    previousProgress: number
    progress: number
    status: GoalStatus | null
    note: string | null
    createdAt: string
}

export interface Goal {
    id: string
    title: string
    description: string | null
    status: GoalStatus
    startDate: string | null // @db.Date -> ISO string
    targetDate: string | null // @db.Date -> ISO string
    completedAt: string | null
    progress: number
    progressLogs?: GoalProgressLog[]
}

export interface GoalInput {
    title: string
    description: string | null
    status: GoalStatus
    startDate: string | null // yyyy-mm-dd
    targetDate: string | null // yyyy-mm-dd
    progress: number
}

export type GoalFilter = "ALL" | GoalStatus
