import type { HabitFrequency } from "@/server/generated/client";
import type { HabitIcon } from "@workspace/shared/schema/personal-growth";

// Habit DTOs. Dates are "YYYY-MM-DD" in the user's calendar (the client sends "today").

export interface HabitDto {
    id: string;
    name: string;
    description: string | null;
    icon: HabitIcon;
    frequency: HabitFrequency;
    targetCount: number;
    isActive: boolean;
    startDate: string;
    /** Done flags for `HabitsOverviewDto.weekDates`, same order. */
    week: boolean[];
    /** Check-ins since Monday of the current week. */
    thisWeekCount: number;
    /** Days (DAILY) or weeks (WEEKLY / CUSTOM) in a row. */
    streak: number;
    /** Completion over the last 28 days, 0-100. */
    rate: number;
}

export interface HabitHeatmapDayDto {
    date: string;
    /** Share of active habits done that day (0-1); null for days after today. */
    ratio: number | null;
    done: number;
    total: number;
}

export interface HabitsOverviewDto {
    today: string;
    /** The last 7 days, oldest first, ending today. */
    weekDates: string[];
    habits: HabitDto[];
    stats: {
        activeHabits: number;
        doneToday: number;
        bestStreak: number;
        averageRate: number;
    };
    /** 12 Monday-first weeks, oldest first, ending with the current week. */
    heatmap: HabitHeatmapDayDto[];
}

export interface HabitLogToggleDto {
    habitId: string;
    date: string;
    done: boolean;
}
