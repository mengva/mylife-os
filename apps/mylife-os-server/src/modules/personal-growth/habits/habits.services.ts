import {
    HABIT_DEFAULT_ICON,
    HABIT_HEATMAP_WEEKS,
    HABIT_ICONS,
    HABIT_RATE_DAYS,
    HABIT_WEEK_DAYS,
    type HabitIcon,
    type ZodValidationCreateHabit,
    type ZodValidationHabitsOverview,
    type ZodValidationSetHabitActive,
    type ZodValidationToggleHabitLog,
    type ZodValidationUpdateHabit,
} from "@workspace/shared/schema/personal-growth";
import {
    daysBetweenDateOnly,
    dateOnlyToDate,
    emptyToNull,
    personalGrowthError,
    shiftDateOnly,
    startOfWeek,
    toDateOnly,
    type PersonalGrowthActor,
} from "../personal-growth.utils";
import { PreferencesServices } from "@/server/modules/settings/preferences/preferences.services";
import { TrashServices } from "@/server/modules/settings/trash/trash.services";
import { HabitsRepository as Repo, type HabitRow } from "./habits.repository";
import type { HabitDto, HabitHeatmapDayDto, HabitLogToggleDto, HabitsOverviewDto } from "./habits.type";

/** Check-ins older than this are not needed for streaks or the heatmap. */
const LOOKBACK_DAYS = 400;

const toIcon = (value: string | null): HabitIcon =>
    value && (HABIT_ICONS as readonly string[]).includes(value) ? (value as HabitIcon) : HABIT_DEFAULT_ICON;

/** Daily habits: days in a row up to today (or yesterday, if today is not ticked yet). */
function dailyStreak(done: Set<string>, today: string): number {
    let day = done.has(today) ? today : shiftDateOnly(today, -1);
    let streak = 0;
    while (done.has(day) && streak < LOOKBACK_DAYS) {
        streak += 1;
        day = shiftDateOnly(day, -1);
    }
    return streak;
}

/** Weekly habits: weeks in a row that met the target (the current week counts once it is met). */
function weeklyStreak(done: Set<string>, firstDayOfWeek: string, target: number): number {
    const countWeek = (firstDay: string) => {
        let count = 0;
        for (let i = 0; i < 7; i++) if (done.has(shiftDateOnly(firstDay, i))) count += 1;
        return count;
    };
    let week = firstDayOfWeek;
    if (countWeek(week) < target) week = shiftDateOnly(week, -7);
    let streak = 0;
    while (countWeek(week) >= target && streak * 7 < LOOKBACK_DAYS) {
        streak += 1;
        week = shiftDateOnly(week, -7);
    }
    return streak;
}

/** Times per week; a daily habit is ticked once a day. */
const targetFor = (input: Pick<ZodValidationCreateHabit, "frequency" | "targetCount">) =>
    input.frequency === "DAILY" ? 1 : input.targetCount;

type HabitWithDone = HabitRow & { done: Set<string>; start: string };

function toHabitDto(habit: HabitWithDone, today: string, firstDayOfWeek: string, weekDates: string[]): HabitDto {
    const weekly = habit.frequency !== "DAILY";
    const target = weekly ? Math.max(1, habit.targetCount) : 1;

    // Rate over the last 28 days, or since the habit started if that is more recent.
    const tracked = Math.max(1, Math.min(HABIT_RATE_DAYS, daysBetweenDateOnly(habit.start, today) + 1));
    let doneInWindow = 0;
    for (let i = 0; i < tracked; i++) if (habit.done.has(shiftDateOnly(today, -i))) doneInWindow += 1;
    const expected = weekly ? (target * tracked) / 7 : tracked;

    let thisWeekCount = 0;
    for (let d = firstDayOfWeek; d <= today; d = shiftDateOnly(d, 1)) if (habit.done.has(d)) thisWeekCount += 1;

    return {
        id: habit.id,
        name: habit.name,
        description: habit.description,
        icon: toIcon(habit.icon),
        frequency: habit.frequency,
        targetCount: target,
        isActive: habit.isActive,
        startDate: habit.start,
        week: weekDates.map((date) => habit.done.has(date)),
        thisWeekCount,
        streak: weekly ? weeklyStreak(habit.done, firstDayOfWeek, target) : dailyStreak(habit.done, today),
        rate: Math.min(100, Math.round((doneInWindow / Math.max(expected, 1)) * 100)),
    };
}

export class HabitsServices {
    static async overview(actor: PersonalGrowthActor, input: ZodValidationHabitsOverview): Promise<HabitsOverviewDto> {
        const today = input.today;
        const [rows, weekStartsOn] = await Promise.all([
            Repo.findWithLogsSince(actor.userId, dateOnlyToDate(shiftDateOnly(today, -LOOKBACK_DAYS))),
            PreferencesServices.weekStartsOn(actor.userId),
        ]);
        const firstDayOfWeek = startOfWeek(today, weekStartsOn);
        const habits: HabitWithDone[] = rows.map((row) => ({
            ...row,
            start: toDateOnly(row.startDate),
            done: new Set(row.logs.map((log) => toDateOnly(log.date))),
        }));

        const weekDates = Array.from({ length: HABIT_WEEK_DAYS }, (_, i) => shiftDateOnly(today, i - (HABIT_WEEK_DAYS - 1)));
        const dtos = habits.map((habit) => toHabitDto(habit, today, firstDayOfWeek, weekDates));
        const active = habits.filter((h) => h.isActive);
        const activeDtos = dtos.filter((h) => h.isActive);

        // Heatmap: weeks start on the user's first day; each day = share of the habits that were active and started by then.
        const firstDay = shiftDateOnly(firstDayOfWeek, -7 * (HABIT_HEATMAP_WEEKS - 1));
        const heatmap: HabitHeatmapDayDto[] = Array.from({ length: HABIT_HEATMAP_WEEKS * 7 }, (_, i) => {
            const date = shiftDateOnly(firstDay, i);
            if (date > today) return { date, ratio: null, done: 0, total: 0 };
            const eligible = active.filter((h) => h.start <= date);
            const done = eligible.filter((h) => h.done.has(date)).length;
            return { date, ratio: eligible.length ? done / eligible.length : 0, done, total: eligible.length };
        });

        return {
            today,
            weekDates,
            habits: dtos,
            stats: {
                activeHabits: active.length,
                doneToday: active.filter((h) => h.done.has(today)).length,
                bestStreak: Math.max(0, ...activeDtos.map((h) => h.streak)),
                averageRate: activeDtos.length
                    ? Math.round(activeDtos.reduce((sum, h) => sum + h.rate, 0) / activeDtos.length)
                    : 0,
            },
            heatmap,
        };
    }

    static async create(actor: PersonalGrowthActor, input: ZodValidationCreateHabit) {
        const row = await Repo.create({
            userId: actor.userId,
            name: input.name,
            description: emptyToNull(input.description),
            icon: input.icon,
            frequency: input.frequency,
            targetCount: targetFor(input),
            startDate: dateOnlyToDate(input.startDate),
        });
        return { id: row.id };
    }

    /** Ticked days, the pause state and the description stay as they are. Streaks and rates follow the new target. */
    static async update(actor: PersonalGrowthActor, input: ZodValidationUpdateHabit) {
        const { count } = await Repo.update(actor.userId, input.id, {
            name: input.name,
            icon: input.icon,
            frequency: input.frequency,
            targetCount: targetFor(input),
            startDate: dateOnlyToDate(input.startDate),
        });
        if (count === 0) {
            const exists = await Repo.findById(actor.userId, input.id);
            return exists
                ? personalGrowthError(actor, "habitStartAfterLog", "BAD_REQUEST")
                : personalGrowthError(actor, "habitNotFound", "NOT_FOUND");
        }
        return { id: input.id };
    }

    static async setActive(actor: PersonalGrowthActor, input: ZodValidationSetHabitActive) {
        const { count } = await Repo.setActive(actor.userId, input.id, input.isActive);
        if (count === 0) return personalGrowthError(actor, "habitNotFound", "NOT_FOUND");
        return { id: input.id, isActive: input.isActive };
    }

    /** Moves the habit and its ticked days to the trash (restorable for TRASH_RETENTION_DAYS); `trashItemId` lets the client offer "Undo". */
    static async remove(actor: PersonalGrowthActor, id: string): Promise<{ id: string; trashItemId: string }> {
        const trashItemId = await TrashServices.trash(actor.userId, "habit", id);
        if (!trashItemId) return personalGrowthError(actor, "habitNotFound", "NOT_FOUND");
        return { id, trashItemId };
    }

    /** Ticks or unticks one day. Paused habits and days before the start date are refused. */
    static async toggleLog(actor: PersonalGrowthActor, input: ZodValidationToggleHabitLog): Promise<HabitLogToggleDto> {
        const habit = await Repo.findById(actor.userId, input.habitId);
        if (!habit) return personalGrowthError(actor, "habitNotFound", "NOT_FOUND");
        if (!habit.isActive) return personalGrowthError(actor, "habitPausedLocked", "BAD_REQUEST");
        if (input.date < toDateOnly(habit.startDate)) {
            return personalGrowthError(actor, "habitDateBeforeStart", "BAD_REQUEST");
        }

        const date = dateOnlyToDate(input.date);
        if (input.done) await Repo.upsertLog(habit.id, date);
        else await Repo.deleteLog(habit.id, date);
        return { habitId: habit.id, date: input.date, done: input.done };
    }
}
