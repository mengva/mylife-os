import type {
    ZodValidationCreateActivity,
    ZodValidationCreateActivityCategory,
    ZodValidationListActivities,
    ZodValidationToggleActivity,
    ZodValidationUpdateActivity,
} from "@workspace/shared/schema/daily-life";
import {
    dailyLifeError,
    emptyToNull,
    isUniqueViolation,
    type DailyLifeActor,
} from "../daily-life.utils";
import { TrashServices } from "@/server/modules/settings/trash/trash.services";
import {
    ActivitiesRepository as Repo,
    type ActivityCategoryRow,
    type ActivityRow,
} from "./activities.repository";
import type { ActivityCategoryDto, ActivityDto } from "./activities.type";

export const toActivityDto = (row: ActivityRow): ActivityDto => ({
    id: row.id,
    categoryId: row.categoryId,
    title: row.title,
    description: row.description,
    location: row.location,
    startAt: row.startAt.toISOString(),
    endAt: row.endAt ? row.endAt.toISOString() : null,
    isAllDay: row.isAllDay,
    isCompleted: row.isCompleted,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
});

const toCategoryDto = (row: ActivityCategoryRow): ActivityCategoryDto => ({
    id: row.id,
    name: row.name,
    icon: row.icon,
    color: row.color,
    sortOrder: row.sortOrder,
    isActive: row.isActive,
});

/** Normalizes the editable fields. An all-day activity has no end time. */
const toActivityData = (input: ZodValidationCreateActivity) => ({
    title: input.title,
    categoryId: input.categoryId ?? null,
    description: emptyToNull(input.description),
    location: emptyToNull(input.location),
    startAt: new Date(input.startAt),
    endAt: !input.isAllDay && input.endAt ? new Date(input.endAt) : null,
    isAllDay: input.isAllDay,
});

export class ActivitiesServices {
    static async list(actor: DailyLifeActor, input: ZodValidationListActivities): Promise<ActivityDto[]> {
        const rows = await Repo.findInRange(actor.userId, new Date(input.from), new Date(input.to));
        return rows.map(toActivityDto);
    }

    static async create(actor: DailyLifeActor, input: ZodValidationCreateActivity): Promise<ActivityDto> {
        return Repo.transaction(async (db) => {
            await this.assertOwnCategory(actor, input.categoryId, db);
            const row = await Repo.create({ userId: actor.userId, ...toActivityData(input) }, db);
            return toActivityDto(row);
        });
    }

    static async update(actor: DailyLifeActor, input: ZodValidationUpdateActivity): Promise<ActivityDto> {
        const { id, ...fields } = input;
        return Repo.transaction(async (db) => {
            await this.assertOwnCategory(actor, fields.categoryId, db);
            const row = await Repo.update(actor.userId, id, toActivityData(fields), db);
            if (!row) return dailyLifeError(actor, "activityNotFound", "NOT_FOUND");
            return toActivityDto(row);
        });
    }

    static async toggle(actor: DailyLifeActor, input: ZodValidationToggleActivity): Promise<ActivityDto> {
        const row = await Repo.update(actor.userId, input.id, { isCompleted: input.isCompleted });
        if (!row) return dailyLifeError(actor, "activityNotFound", "NOT_FOUND");
        return toActivityDto(row);
    }

    /** Moves the activity to the trash (restorable for TRASH_RETENTION_DAYS); `trashItemId` lets the client offer "Undo". */
    static async remove(actor: DailyLifeActor, id: string): Promise<{ id: string; trashItemId: string }> {
        const trashItemId = await TrashServices.trash(actor.userId, "activity", id);
        if (!trashItemId) return dailyLifeError(actor, "activityNotFound", "NOT_FOUND");
        return { id, trashItemId };
    }

    // ---- Categories ----

    static async listCategories(actor: DailyLifeActor): Promise<ActivityCategoryDto[]> {
        const rows = await Repo.findActiveCategories(actor.userId);
        return rows.map(toCategoryDto);
    }

    /** New categories go to the end of the list. Names are unique per user. */
    static async createCategory(
        actor: DailyLifeActor,
        input: ZodValidationCreateActivityCategory
    ): Promise<ActivityCategoryDto> {
        try {
            return await Repo.transaction(async (db) => {
                const sortOrder = await Repo.countCategories(actor.userId, db);
                const row = await Repo.createCategory(
                    { userId: actor.userId, name: input.name, color: input.color, sortOrder },
                    db
                );
                return toCategoryDto(row);
            });
        } catch (error) {
            if (isUniqueViolation(error)) return dailyLifeError(actor, "categoryExists", "CONFLICT");
            throw error;
        }
    }

    /** A category id sent by the client must belong to the same user. */
    private static async assertOwnCategory(
        actor: DailyLifeActor,
        categoryId: string | null | undefined,
        db: Parameters<typeof Repo.findCategoryById>[2]
    ): Promise<void> {
        if (!categoryId) return;
        const category = await Repo.findCategoryById(actor.userId, categoryId, db);
        if (!category) dailyLifeError(actor, "categoryNotFound", "NOT_FOUND");
    }
}
