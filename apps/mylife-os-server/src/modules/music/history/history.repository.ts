import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";
import type { ListenEndStatus } from "@workspace/shared/schema/music";

const HISTORY_SELECT = {
    id: true,
    status: true,
    startedAt: true,
    lastPosition: true,
    duration: true,
    completionRate: true,
    source: true,
    song: { select: { id: true, title: true, coverAsset: { select: { storageKey: true } } } },
} satisfies Prisma.ListeningHistorySelect;

export type HistoryRow = Prisma.ListeningHistoryGetPayload<{ select: typeof HISTORY_SELECT }>;

export interface HistoryFilter {
    /** Only listens that started at or after this moment. */
    from: Date | null;
    status?: ListenEndStatus;
    search?: string;
}

const whereOf = (userId: string, filter: HistoryFilter): Prisma.ListeningHistoryWhereInput => {
    const term = filter.search?.trim();
    return {
        userId,
        ...(filter.from ? { startedAt: { gte: filter.from } } : {}),
        ...(filter.status ? { status: filter.status } : {}),
        ...(term ? { song: { title: { contains: term, mode: "insensitive" } } } : {}),
    };
};

export class MusicHistoryRepository {
    static findEntries(userId: string, filter: HistoryFilter, skip: number, take: number) {
        const where = whereOf(userId, filter);
        return prisma.$transaction([
            prisma.listeningHistory.findMany({
                where,
                select: HISTORY_SELECT,
                orderBy: [{ startedAt: "desc" }, { id: "asc" }],
                skip,
                take,
            }),
            prisma.listeningHistory.count({ where }),
        ]);
    }

    /** Number of listens and time listened, per song and status. */
    static groupBySongAndStatus(userId: string, filter: HistoryFilter) {
        return prisma.listeningHistory.groupBy({
            by: ["songId", "status"],
            where: whereOf(userId, filter),
            _count: { _all: true },
            _sum: { duration: true },
        });
    }

    /** Deletes one of the caller's listens; count is 0 when it does not exist or belongs to someone else. */
    static deleteEntry(userId: string, id: string) {
        return prisma.listeningHistory.deleteMany({ where: { id, userId } });
    }

    static deleteAll(userId: string) {
        return prisma.listeningHistory.deleteMany({ where: { userId } });
    }
}
