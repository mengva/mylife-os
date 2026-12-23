import { toDateOnly } from "./trash.handlers.shared";
import type { ActivitySnapshot, GoalSnapshot, HabitSnapshot, LearningSnapshot, TrashHandler } from "./trash.type";

// Daily life and personal growth: activities, goals, habits, learning records.
// None has a unique name or date, so a restore never conflicts with data added since.

/** An activity (`ref` = its id). */
export const activityHandler: TrashHandler<ActivitySnapshot> = {
    entity: "activity",

    async capture(db, userId, ref) {
        const found = await db.activity.findFirst({
            where: { id: ref, userId },
            include: { category: { select: { name: true } } },
        });
        if (!found) return null;
        const { category, ...activity } = found;

        await db.activity.delete({ where: { id: activity.id } });

        return {
            entityId: activity.id,
            summary: {
                title: activity.title,
                startAt: activity.startAt.toISOString(),
                isAllDay: activity.isAllDay,
                location: activity.location,
                categoryName: category?.name ?? null,
            },
            snapshot: { activity },
        };
    },

    async restore(db, actor, { activity }) {
        const userId = actor.userId;
        // A category deleted since: the activity comes back without one (as deleting it would have left it).
        const category = activity.categoryId
            ? await db.activityCategory.findFirst({ where: { id: activity.categoryId, userId }, select: { id: true } })
            : null;
        await db.activity.create({ data: { ...activity, userId, categoryId: category?.id ?? null } });
    },
};

/** A goal (`ref` = its id), with its progress history. */
export const goalHandler: TrashHandler<GoalSnapshot> = {
    entity: "goal",

    async capture(db, userId, ref) {
        const found = await db.goal.findFirst({ where: { id: ref, userId }, include: { progressLogs: true } });
        if (!found) return null;
        const { progressLogs, ...goal } = found;

        // Same as before: the progress history goes by cascade.
        await db.goal.delete({ where: { id: goal.id } });

        return {
            entityId: goal.id,
            summary: {
                title: goal.title,
                status: goal.status,
                progress: goal.progress,
                targetDate: goal.targetDate ? toDateOnly(goal.targetDate) : null,
            },
            snapshot: { goal, progressLogs },
        };
    },

    async restore(db, actor, { goal, progressLogs }) {
        await db.goal.create({ data: { ...goal, userId: actor.userId } });
        if (progressLogs.length > 0) await db.goalProgressLog.createMany({ data: progressLogs });
    },
};

/** A habit (`ref` = its id), with its ticked days. */
export const habitHandler: TrashHandler<HabitSnapshot> = {
    entity: "habit",

    async capture(db, userId, ref) {
        const found = await db.habit.findFirst({ where: { id: ref, userId }, include: { logs: true } });
        if (!found) return null;
        const { logs, ...habit } = found;

        // Same as before: the ticked days go by cascade.
        await db.habit.delete({ where: { id: habit.id } });

        return {
            entityId: habit.id,
            summary: { name: habit.name, icon: habit.icon, frequency: habit.frequency, logCount: logs.length },
            snapshot: { habit, logs },
        };
    },

    async restore(db, actor, { habit, logs }) {
        await db.habit.create({ data: { ...habit, userId: actor.userId } });
        if (logs.length > 0) await db.habitLog.createMany({ data: logs });
    },
};

/** A learning record (`ref` = its id). */
export const learningHandler: TrashHandler<LearningSnapshot> = {
    entity: "learning",

    async capture(db, userId, ref) {
        const record = await db.learningRecord.findFirst({ where: { id: ref, userId } });
        if (!record) return null;

        await db.learningRecord.delete({ where: { id: record.id } });

        return {
            entityId: record.id,
            summary: {
                title: record.title,
                topic: record.topic,
                learnedAt: record.learnedAt.toISOString(),
                durationMinutes: record.durationMinutes,
            },
            snapshot: { record },
        };
    },

    async restore(db, actor, { record }) {
        await db.learningRecord.create({ data: { ...record, userId: actor.userId } });
    },
};
