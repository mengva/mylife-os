import type { GoalStatus } from "@/server/generated/client";
import type {
    ZodValidationCreateGoal,
    ZodValidationListGoals,
    ZodValidationUpdateGoal,
    ZodValidationUpdateGoalProgress,
} from "@workspace/shared/schema/personal-growth";
import {
    emptyToNull,
    optionalDateOnly,
    personalGrowthError,
    toOptionalDateOnly,
    type PersonalGrowthActor,
} from "../personal-growth.utils";
import { TrashServices } from "@/server/modules/settings/trash/trash.services";
import { GoalsRepository as Repo, type GoalProgressLogRow, type GoalRow } from "./goals.repository";
import type { GoalDetailDto, GoalDto, GoalProgressLogDto } from "./goals.type";

export const toGoalDto = (row: GoalRow): GoalDto => ({
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    startDate: toOptionalDateOnly(row.startDate),
    targetDate: toOptionalDateOnly(row.targetDate),
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    progress: row.progress,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
});

const toLogDto = (row: GoalProgressLogRow): GoalProgressLogDto => ({
    id: row.id,
    previousProgress: row.previousProgress,
    progress: row.progress,
    status: row.status,
    note: row.note,
    createdAt: row.createdAt.toISOString(),
});

/**
 * Keeps status and progress consistent:
 * - CANCELLED stays cancelled whatever the progress;
 * - COMPLETED, or 100%, means completed at 100%;
 * - a completed goal moved below 100% goes back to in progress;
 * - any progress on a not-started goal means in progress.
 */
export function resolveGoalState(
    status: GoalStatus,
    progress: number,
    previous: { status: GoalStatus; completedAt: Date | null } | null
): { status: GoalStatus; progress: number; completedAt: Date | null } {
    let nextStatus = status;
    let nextProgress = progress;

    if (status !== "CANCELLED") {
        if (status === "COMPLETED" && previous?.status !== "COMPLETED") nextProgress = 100;
        if (nextProgress >= 100) nextStatus = "COMPLETED";
        else if (status === "COMPLETED") nextStatus = "IN_PROGRESS";
        else if (nextProgress > 0 && status === "NOT_STARTED") nextStatus = "IN_PROGRESS";
    }

    const completedAt =
        nextStatus === "COMPLETED"
            ? previous?.status === "COMPLETED" && previous.completedAt
                ? previous.completedAt
                : new Date()
            : null;

    return { status: nextStatus, progress: nextProgress, completedAt };
}

export class GoalsServices {
    static async list(actor: PersonalGrowthActor, input: ZodValidationListGoals): Promise<GoalDto[]> {
        const rows = await Repo.findMany(actor.userId, input);
        return rows.map(toGoalDto);
    }

    static async get(actor: PersonalGrowthActor, id: string): Promise<GoalDetailDto> {
        const row = await Repo.findDetail(actor.userId, id);
        if (!row) return personalGrowthError(actor, "goalNotFound", "NOT_FOUND");
        return { ...toGoalDto(row), progressLogs: row.progressLogs.map(toLogDto) };
    }

    static async create(actor: PersonalGrowthActor, input: ZodValidationCreateGoal): Promise<GoalDto> {
        const state = resolveGoalState(input.status, input.progress, null);
        return Repo.transaction(async (db) => {
            const goal = await Repo.create(
                {
                    userId: actor.userId,
                    title: input.title,
                    description: emptyToNull(input.description),
                    startDate: optionalDateOnly(input.startDate),
                    targetDate: optionalDateOnly(input.targetDate),
                    ...state,
                },
                db
            );
            if (state.progress > 0) {
                await Repo.createLog(
                    { goalId: goal.id, previousProgress: 0, progress: state.progress, status: state.status },
                    db
                );
            }
            return toGoalDto(goal);
        });
    }

    static async update(actor: PersonalGrowthActor, input: ZodValidationUpdateGoal): Promise<GoalDto> {
        return Repo.transaction(async (db) => {
            const current = await Repo.findById(actor.userId, input.id, db);
            if (!current) return personalGrowthError(actor, "goalNotFound", "NOT_FOUND");

            const state = resolveGoalState(input.status, input.progress, current);
            const goal = await Repo.update(
                input.id,
                {
                    title: input.title,
                    description: emptyToNull(input.description),
                    startDate: optionalDateOnly(input.startDate),
                    targetDate: optionalDateOnly(input.targetDate),
                    ...state,
                },
                db
            );
            if (state.progress !== current.progress) {
                await Repo.createLog(
                    {
                        goalId: goal.id,
                        previousProgress: current.progress,
                        progress: state.progress,
                        status: state.status,
                    },
                    db
                );
            }
            return toGoalDto(goal);
        });
    }

    /** Writes the history row and the new progress / status in one transaction. */
    static async updateProgress(actor: PersonalGrowthActor, input: ZodValidationUpdateGoalProgress): Promise<GoalDto> {
        return Repo.transaction(async (db) => {
            const current = await Repo.findById(actor.userId, input.id, db);
            if (!current) return personalGrowthError(actor, "goalNotFound", "NOT_FOUND");

            const note = emptyToNull(input.note);
            if (input.progress === current.progress && !note) return toGoalDto(current);

            const state = resolveGoalState(current.status, input.progress, current);
            const goal = await Repo.update(input.id, state, db);
            await Repo.createLog(
                {
                    goalId: goal.id,
                    previousProgress: current.progress,
                    progress: state.progress,
                    status: state.status,
                    note,
                },
                db
            );
            return toGoalDto(goal);
        });
    }

    /** Moves the goal and its progress history to the trash (restorable for TRASH_RETENTION_DAYS); `trashItemId` lets the client offer "Undo". */
    static async remove(actor: PersonalGrowthActor, id: string): Promise<{ id: string; trashItemId: string }> {
        const trashItemId = await TrashServices.trash(actor.userId, "goal", id);
        if (!trashItemId) return personalGrowthError(actor, "goalNotFound", "NOT_FOUND");
        return { id, trashItemId };
    }
}
