import {
    LEARNING_LIST_LIMIT,
    LEARNING_WEEKS,
    type ZodValidationCreateLearning,
    type ZodValidationLearningOverview,
    type ZodValidationListLearning,
    type ZodValidationUpdateLearning,
} from "@workspace/shared/schema/personal-growth";
import {
    dateOnlyToDate,
    dateOnlyToTimestamp,
    emptyToNull,
    personalGrowthError,
    shiftDateOnly,
    toDateOnly,
    type PersonalGrowthActor,
} from "../personal-growth.utils";
import { TrashServices } from "@/server/modules/settings/trash/trash.services";
import { LearningRepository as Repo, type LearningRecordRow } from "./learning.repository";
import type { LearningListDto, LearningOverviewDto, LearningRecordDto } from "./learning.type";

const toRecordDto = (row: LearningRecordRow): LearningRecordDto => ({
    id: row.id,
    title: row.title,
    topic: row.topic,
    description: row.description,
    resourceUrl: row.resourceUrl,
    learnedAt: toDateOnly(row.learnedAt),
    durationMinutes: row.durationMinutes ?? 0,
});

const toRecordData = (input: ZodValidationCreateLearning) => ({
    title: input.title,
    topic: emptyToNull(input.topic),
    description: emptyToNull(input.description),
    resourceUrl: emptyToNull(input.resourceUrl),
    durationMinutes: input.durationMinutes,
    learnedAt: dateOnlyToTimestamp(input.learnedAt),
});

export class LearningServices {
    static async list(actor: PersonalGrowthActor, input: ZodValidationListLearning): Promise<LearningListDto> {
        const { items, total } = await Repo.findMany(actor.userId, input, LEARNING_LIST_LIMIT);
        return { items: items.map(toRecordDto), total };
    }

    static async overview(actor: PersonalGrowthActor, input: ZodValidationLearningOverview): Promise<LearningOverviewDto> {
        const firstDay = shiftDateOnly(input.today, -(LEARNING_WEEKS * 7 - 1));
        const [totals, byTopic, recent] = await Promise.all([
            Repo.totals(actor.userId),
            Repo.sumByTopic(actor.userId),
            Repo.findSince(actor.userId, dateOnlyToDate(firstDay)),
        ]);

        const weekly = Array.from({ length: LEARNING_WEEKS }, (_, i) => {
            const end = shiftDateOnly(input.today, -7 * (LEARNING_WEEKS - 1 - i));
            return { start: shiftDateOnly(end, -6), end, minutes: 0 };
        });
        for (const record of recent) {
            const day = toDateOnly(record.learnedAt);
            const week = weekly.find((w) => day >= w.start && day <= w.end);
            if (week) week.minutes += record.durationMinutes ?? 0;
        }

        const sessions = totals._count._all;
        const totalMinutes = totals._sum.durationMinutes ?? 0;
        return {
            stats: {
                totalMinutes,
                sessions,
                topics: byTopic.length,
                averageMinutes: sessions ? Math.round(totalMinutes / sessions) : 0,
            },
            weekly,
            byTopic: byTopic
                .map((r) => ({ topic: r.topic, minutes: r._sum.durationMinutes ?? 0, sessions: r._count._all }))
                .sort((a, b) => b.minutes - a.minutes || b.sessions - a.sessions),
        };
    }

    static async create(actor: PersonalGrowthActor, input: ZodValidationCreateLearning): Promise<LearningRecordDto> {
        const row = await Repo.create({ userId: actor.userId, ...toRecordData(input) });
        return toRecordDto(row);
    }

    static async update(actor: PersonalGrowthActor, input: ZodValidationUpdateLearning) {
        const { count } = await Repo.update(actor.userId, input.id, toRecordData(input));
        if (count === 0) return personalGrowthError(actor, "learningNotFound", "NOT_FOUND");
        return { id: input.id };
    }

    /** Moves the learning record to the trash (restorable for TRASH_RETENTION_DAYS); `trashItemId` lets the client offer "Undo". */
    static async remove(actor: PersonalGrowthActor, id: string): Promise<{ id: string; trashItemId: string }> {
        const trashItemId = await TrashServices.trash(actor.userId, "learning", id);
        if (!trashItemId) return personalGrowthError(actor, "learningNotFound", "NOT_FOUND");
        return { id, trashItemId };
    }
}
