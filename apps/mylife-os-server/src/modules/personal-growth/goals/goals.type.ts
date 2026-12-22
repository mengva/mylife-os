import type { GoalStatus } from "@/server/generated/client";

// Goal DTOs. Dates are "YYYY-MM-DD", timestamps ISO strings.

export interface GoalDto {
    id: string;
    title: string;
    description: string | null;
    status: GoalStatus;
    startDate: string | null;
    targetDate: string | null;
    completedAt: string | null;
    progress: number;
    createdAt: string;
    updatedAt: string;
}

export interface GoalProgressLogDto {
    id: string;
    previousProgress: number;
    progress: number;
    status: GoalStatus | null;
    note: string | null;
    createdAt: string;
}

export interface GoalDetailDto extends GoalDto {
    /** Newest first. */
    progressLogs: GoalProgressLogDto[];
}
