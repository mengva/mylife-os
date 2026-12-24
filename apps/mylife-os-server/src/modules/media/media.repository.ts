import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";
import type { MediaReadyData } from "./media.type";

type DbClient = Prisma.TransactionClient | typeof prisma;

const ASSET_SELECT = {
    id: true,
    userId: true,
    kind: true,
    status: true,
    storageKey: true,
    resourceType: true,
    createdAt: true,
    songCover: { select: { id: true } },
    profileAvatar: { select: { userId: true } },
} satisfies Prisma.MediaAssetSelect;

export type MediaAssetRow = Prisma.MediaAssetGetPayload<{ select: typeof ASSET_SELECT }>;

/** What the clean-up needs to delete a file. */
const PURGE_SELECT = { id: true, storageKey: true, resourceType: true } satisfies Prisma.MediaAssetSelect;
export type MediaPurgeRow = Prisma.MediaAssetGetPayload<{ select: typeof PURGE_SELECT }>;

export class MediaRepository {
    static create(data: Prisma.MediaAssetUncheckedCreateInput, db: DbClient = prisma) {
        return db.mediaAsset.create({ data, select: ASSET_SELECT });
    }

    /** The caller's asset, or null when it does not exist or belongs to someone else. */
    static findOwned(userId: string, id: string, db: DbClient = prisma) {
        return db.mediaAsset.findFirst({ where: { id, userId }, select: ASSET_SELECT });
    }

    static countPendingSince(userId: string, since: Date) {
        return prisma.mediaAsset.count({ where: { userId, status: "PENDING", createdAt: { gte: since } } });
    }

    static markReady(id: string, data: MediaReadyData, db: DbClient = prisma) {
        return db.mediaAsset.update({
            where: { id },
            data: { status: "READY", format: data.format, sizeBytes: BigInt(data.sizeBytes), width: data.width, height: data.height },
        });
    }

    /** No longer used: the file is removed from storage after DELETED_MEDIA_RETENTION_MS. */
    static markDeleted(ids: string[], db: DbClient = prisma) {
        if (ids.length === 0) return Promise.resolve({ count: 0 });
        return db.mediaAsset.updateMany({
            where: { id: { in: ids }, status: { not: "DELETED" } },
            data: { status: "DELETED", deletedAt: new Date() },
        });
    }

    /** Uploads never confirmed, and files deleted long enough ago. */
    static findPurgeable(pendingBefore: Date, deletedBefore: Date, take: number) {
        return prisma.mediaAsset.findMany({
            where: {
                OR: [
                    { status: "PENDING", createdAt: { lt: pendingBefore } },
                    { status: "DELETED", deletedAt: { lt: deletedBefore } },
                ],
            },
            select: PURGE_SELECT,
            orderBy: { createdAt: "asc" },
            take,
        });
    }

    static deleteById(id: string) {
        return prisma.mediaAsset.delete({ where: { id } });
    }
}
