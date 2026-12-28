import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";
import { LIBRARY_SELECT } from "@/server/modules/media/media.utils";

type DbClient = Prisma.TransactionClient | typeof prisma;

// Lists are read by MediaRepository.findLibrary, which the chat uses too.
export class GalleryRepository {
    static transaction<T>(run: (db: Prisma.TransactionClient) => Promise<T>): Promise<T> {
        return prisma.$transaction(run);
    }

    static findOwned(userId: string, id: string) {
        return prisma.galleryItem.findFirst({ where: { id, userId, deletedAt: null }, select: LIBRARY_SELECT });
    }

    static findByAsset(userId: string, assetId: string) {
        return prisma.galleryItem.findFirst({ where: { assetId, userId, deletedAt: null }, select: LIBRARY_SELECT });
    }

    static create(data: { userId: string; assetId: string; takenAt?: Date }, db: DbClient = prisma) {
        return db.galleryItem.create({ data, select: LIBRARY_SELECT });
    }

    /** False when the item is not the user's. */
    static async update(userId: string, id: string, data: { caption?: string | null; takenAt?: Date; isFavorite?: boolean }): Promise<boolean> {
        const { count } = await prisma.galleryItem.updateMany({ where: { id, userId, deletedAt: null }, data });
        return count === 1;
    }
}
