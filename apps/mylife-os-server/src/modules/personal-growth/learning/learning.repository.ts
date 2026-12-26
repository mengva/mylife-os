import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

const RECORD_SELECT = {
    id: true,
    title: true,
    topic: true,
    description: true,
    resourceUrl: true,
    learnedAt: true,
    durationMinutes: true,
} satisfies Prisma.LearningRecordSelect;

export type LearningRecordRow = Prisma.LearningRecordGetPayload<{ select: typeof RECORD_SELECT }>;

export class LearningRepository {
    static async findMany(
        userId: string,
        filter: { topic?: string | null; search?: string },
        take: number
    ) {
        const search = filter.search?.trim();
        const where: Prisma.LearningRecordWhereInput = {
            userId,
            // undefined = every topic; "" or null = records without a topic.
            ...(filter.topic === undefined ? {} : { topic: filter.topic ? filter.topic : null }),
            ...(search
                ? {
                    OR: [
                        { title: { contains: search, mode: "insensitive" } },
                        { topic: { contains: search, mode: "insensitive" } },
                        { description: { contains: search, mode: "insensitive" } },
                    ],
                }
                : {}),
        };
        const [items, total] = await Promise.all([
            prisma.learningRecord.findMany({
                where,
                orderBy: [{ learnedAt: "desc" }, { createdAt: "desc" }],
                take,
                select: RECORD_SELECT,
            }),
            prisma.learningRecord.count({ where }),
        ]);
        return { items, total };
    }

    static totals(userId: string) {
        return prisma.learningRecord.aggregate({
            where: { userId },
            _sum: { durationMinutes: true },
            _count: { _all: true },
        });
    }

    static sumByTopic(userId: string) {
        return prisma.learningRecord.groupBy({
            by: ["topic"],
            where: { userId },
            _sum: { durationMinutes: true },
            _count: { _all: true },
        });
    }

    static findSince(userId: string, since: Date) {
        return prisma.learningRecord.findMany({
            where: { userId, learnedAt: { gte: since } },
            select: { learnedAt: true, durationMinutes: true },
        });
    }

    static create(data: Prisma.LearningRecordUncheckedCreateInput) {
        return prisma.learningRecord.create({ data, select: RECORD_SELECT });
    }

    /** Changes the record only when it belongs to the user. */
    static update(userId: string, id: string, data: Prisma.LearningRecordUncheckedUpdateManyInput) {
        return prisma.learningRecord.updateMany({ where: { id, userId }, data });
    }
}
