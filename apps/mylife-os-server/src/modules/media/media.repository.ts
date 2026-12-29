import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";
import type { MediaReadyData } from "./media.type";
import type { MediaVisualKind } from "@workspace/shared/schema/media";
import { legacyFileFacts, LIBRARY_SELECT } from "./media.utils";

type DbClient = Prisma.TransactionClient | typeof prisma;

const ASSET_SELECT = {
    id: true,
    userId: true,
    kind: true,
    status: true,
    storageKey: true,
    resourceType: true,
    isPrivate: true,
    createdAt: true,
    songCover: { select: { id: true } },
    profileAvatar: { select: { userId: true } },
    transactionAttachment: { select: { id: true } },
    messageAttachments: { select: { id: true }, take: 1 },
    songAudio: { select: { id: true } },
    contactAvatar: { select: { id: true } },
    conversationAvatar: { select: { id: true } },
    galleryItem: { select: { id: true } },
    dataBackup: { select: { id: true } },
} satisfies Prisma.MediaAssetSelect;

/**
 * Not used by any feature row. Every link to media_assets must be listed here, or the
 * orphan check would release files still in use.
 */
export const UNLINKED_ASSET = {
    songCover: { is: null },
    profileAvatar: { is: null },
    transactionAttachment: { is: null },
    messageAttachments: { none: {} },
    songAudio: { is: null },
    contactAvatar: { is: null },
    conversationAvatar: { is: null },
    galleryItem: { is: null },
    dataBackup: { is: null },
} satisfies Prisma.MediaAssetWhereInput;

export type MediaAssetRow = Prisma.MediaAssetGetPayload<{ select: typeof ASSET_SELECT }>;

/** The file columns every old file row has. */
export interface LegacyFile {
    storageKey: string;
    fileName: string;
    mimeType: string;
    sizeBytes: bigint;
    createdAt: Date;
    isPrivate: boolean;
}

/** What the clean-up needs to delete a file. */
const PURGE_SELECT = { id: true, storageKey: true, resourceType: true } satisfies Prisma.MediaAssetSelect;
export type MediaPurgeRow = Prisma.MediaAssetGetPayload<{ select: typeof PURGE_SELECT }>;

/** `deletedAt` of a discarded file: so long ago that every clean-up takes it, also when storage failed before. */
const DISCARDED_AT = new Date(0);

const VISUAL_KINDS: MediaVisualKind[] = ["IMAGE", "VIDEO"];

export class MediaRepository {
    static create(data: Prisma.MediaAssetUncheckedCreateInput, db: DbClient = prisma) {
        return db.mediaAsset.create({ data, select: ASSET_SELECT });
    }

    /** The caller's asset, or null when it does not exist or belongs to someone else. */
    static findOwned(userId: string, id: string, db: DbClient = prisma) {
        return db.mediaAsset.findFirst({ where: { id, userId }, select: ASSET_SELECT });
    }

    /** Where the photo of one of the user's contacts is stored; null for anything else. */
    static findContactPhoto(userId: string, id: string) {
        return prisma.mediaAsset.findFirst({
            where: { id, userId, status: "READY", contactAvatar: { is: { userId } } },
            select: { storageKey: true, isPrivate: true },
        });
    }

    /** Where a receipt of one of the user's transactions is stored; null for anything else. */
    static findReceipt(userId: string, id: string) {
        return prisma.mediaAsset.findFirst({
            where: { id, userId, status: "READY", transactionAttachment: { is: { userId } } },
            select: { storageKey: true, isPrivate: true },
        });
    }

    /**
     * Where a photo or video is stored, when the user may see it: it is in a message (not deleted) of a
     * conversation they are in, or in their own library. Null for anything else.
     */
    static findChatFile(userId: string, id: string) {
        return prisma.mediaAsset.findFirst({
            where: {
                id,
                status: "READY",
                kind: { in: VISUAL_KINDS },
                OR: [
                    {
                        messageAttachments: {
                            some: { message: { deletedAt: null, conversation: { participants: { some: { userId, leftAt: null } } } } },
                        },
                    },
                    { galleryItem: { is: { userId, deletedAt: null } } },
                ],
            },
            select: { storageKey: true, isPrivate: true, kind: true, format: true },
        });
    }

    /** Where a photo or video of the user's own library is stored, and its name; null for anything else. */
    static findLibraryFile(userId: string, id: string) {
        return prisma.mediaAsset.findFirst({
            where: { id, status: "READY", kind: { in: VISUAL_KINDS }, galleryItem: { is: { userId, deletedAt: null } } },
            select: { storageKey: true, isPrivate: true, kind: true, format: true, fileName: true },
        });
    }

    /** Where the file of one of the user's song audios is stored, and its name; null for anything else. */
    static findSongAudio(userId: string, id: string) {
        return prisma.mediaAsset.findFirst({
            where: { id, status: "READY", songAudio: { is: { userId } } },
            select: { storageKey: true, isPrivate: true, format: true, fileName: true },
        });
    }

    // ---------------------------------------------------------------- library (gallery_items)

    /** Newest first, `take + 1` rows so the caller can tell whether more exist. */
    static findLibrary(userId: string, take: number, kind?: MediaVisualKind, cursor?: string, favoritesOnly = false) {
        return prisma.galleryItem.findMany({
            where: {
                userId,
                deletedAt: null,
                ...(favoritesOnly ? { isFavorite: true } : {}),
                asset: { is: { status: "READY", kind: kind ?? { in: VISUAL_KINDS } } },
            },
            select: LIBRARY_SELECT,
            orderBy: [{ takenAt: "desc" }, { id: "desc" }],
            take: take + 1,
            ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        });
    }

    /** Which of these files are photos or videos in the user's own library. */
    static findLibraryAssets(userId: string, ids: string[]) {
        return prisma.mediaAsset.findMany({
            where: { id: { in: ids }, userId, status: "READY", kind: { in: VISUAL_KINDS }, galleryItem: { is: { userId, deletedAt: null } } },
            select: { id: true, kind: true },
        });
    }

    static addToLibrary(userId: string, assetIds: string[], db: DbClient = prisma) {
        if (assetIds.length === 0) return Promise.resolve({ count: 0 });
        return db.galleryItem.createMany({ data: assetIds.map((assetId) => ({ userId, assetId })) });
    }

    /** Confirmed or released images under `prefix` that are still public, by id. */
    static findPublicImages(prefix: string, take: number, afterId?: string) {
        return prisma.mediaAsset.findMany({
            where: {
                isPrivate: false,
                resourceType: "image",
                status: { not: "PENDING" },
                storageKey: { startsWith: prefix },
                ...(afterId ? { id: { gt: afterId } } : {}),
            },
            select: { id: true, storageKey: true },
            orderBy: { id: "asc" },
            take,
        });
    }

    static markPrivate(id: string) {
        return prisma.mediaAsset.update({ where: { id }, data: { isPrivate: true }, select: { id: true } });
    }

    static countPendingSince(userId: string, since: Date) {
        return prisma.mediaAsset.count({ where: { userId, status: "PENDING", createdAt: { gte: since } } });
    }

    static markReady(id: string, data: MediaReadyData, db: DbClient = prisma) {
        return db.mediaAsset.update({
            where: { id },
            data: {
                status: "READY",
                format: data.format,
                sizeBytes: BigInt(data.sizeBytes),
                width: data.width,
                height: data.height,
                ...(data.durationSeconds !== undefined ? { durationSeconds: data.durationSeconds } : {}),
            },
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

    /**
     * Deleted for good by their owner: due for the clean-up at once, without DELETED_MEDIA_RETENTION_MS.
     * A file something still uses (a photo in a chat) stays as it is.
     */
    static discard(userId: string, ids: string[], db: DbClient = prisma) {
        if (ids.length === 0) return Promise.resolve({ count: 0 });
        return db.mediaAsset.updateMany({
            where: { id: { in: ids }, userId, ...UNLINKED_ASSET },
            data: { status: "DELETED", deletedAt: DISCARDED_AT },
        });
    }

    /** Which of these files were discarded, and are still not used by anything. */
    static findDiscarded(ids: string[]) {
        return prisma.mediaAsset.findMany({
            where: { id: { in: ids }, status: "DELETED", deletedAt: DISCARDED_AT, ...UNLINKED_ASSET },
            select: PURGE_SELECT,
        });
    }

    /**
     * Files in use again (a trash restore): back to READY. Returns the ids that still exist
     * and belong to the user; the others were removed from storage meanwhile.
     */
    static async reclaim(userId: string, ids: string[], db: DbClient = prisma): Promise<string[]> {
        if (ids.length === 0) return [];
        const found = await db.mediaAsset.findMany({
            where: { id: { in: ids }, userId, status: { not: "PENDING" } },
            select: { id: true },
        });
        const foundIds = found.map((row) => row.id);
        if (foundIds.length > 0) {
            await db.mediaAsset.updateMany({ where: { id: { in: foundIds } }, data: { status: "READY", deletedAt: null } });
        }
        return foundIds;
    }

    /**
     * The asset of a file known only from an old copy of its row (a trash item made before
     * media_assets): the user's asset with that storage key, else a new READY one.
     */
    static async adoptLegacyFile(userId: string, file: LegacyFile, db: DbClient = prisma): Promise<string> {
        const existing = await db.mediaAsset.findFirst({ where: { storageKey: file.storageKey, userId }, select: { id: true } });
        if (existing) return existing.id;
        const { kind, resourceType } = legacyFileFacts(file.mimeType);
        const created = await db.mediaAsset.create({
            data: {
                userId,
                kind,
                status: "READY",
                storageKey: file.storageKey,
                resourceType,
                isPrivate: file.isPrivate,
                fileName: file.fileName,
                mimeType: file.mimeType,
                sizeBytes: file.sizeBytes,
                createdAt: file.createdAt,
            },
            select: { id: true },
        });
        return created.id;
    }

    /** READY files no row uses, unchanged since `before`: marked DELETED. Returns how many. */
    static async markOrphansDeleted(before: Date, now: Date = new Date()): Promise<number> {
        const { count } = await prisma.mediaAsset.updateMany({
            where: { status: "READY", updatedAt: { lt: before }, ...UNLINKED_ASSET },
            data: { status: "DELETED", deletedAt: now },
        });
        return count;
    }

    /**
     * Uploads never confirmed, and files deleted long enough ago. A DELETED file still linked
     * to a row is never taken (its file is not removed while something points to it).
     */
    static findPurgeable(pendingBefore: Date, deletedBefore: Date, take: number) {
        return prisma.mediaAsset.findMany({
            where: {
                OR: [
                    { status: "PENDING", createdAt: { lt: pendingBefore } },
                    { status: "DELETED", deletedAt: { lt: deletedBefore }, ...UNLINKED_ASSET },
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
