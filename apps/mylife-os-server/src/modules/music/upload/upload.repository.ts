import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

type DbClient = Prisma.TransactionClient | typeof prisma;

const UPLOAD_SELECT = {
    id: true,
    kind: true,
    title: true,
    isPrimary: true,
    createdAt: true,
    asset: { select: { fileName: true, sizeBytes: true, durationSeconds: true } },
    song: { select: { id: true, title: true, coverAsset: { select: { storageKey: true } } } },
    version: { select: { versionNumber: true } },
} satisfies Prisma.SongAudioSelect;

export type UploadRow = Prisma.SongAudioGetPayload<{ select: typeof UPLOAD_SELECT }>;

export class MusicUploadRepository {
    /** The caller's song, or null when it does not exist or belongs to someone else. */
    static findOwnSong(userId: string, id: string, db: DbClient = prisma) {
        return db.song.findFirst({ where: { id, userId }, select: { id: true } });
    }

    static findVersion(songId: string, id: string) {
        return prisma.songVersion.findFirst({ where: { id, songId }, select: { id: true } });
    }

    /** The name of the caller's file, as they uploaded it. */
    static findFileName(userId: string, assetId: string, db: DbClient = prisma) {
        return db.mediaAsset.findFirst({ where: { id: assetId, userId }, select: { fileName: true } });
    }

    /** A song without lyrics, for an audio file uploaded without choosing a song. */
    static createSong(userId: string, title: string, db: DbClient = prisma) {
        return db.song.create({ data: { userId, title }, select: { id: true } });
    }

    static findRecent(userId: string, skip: number, take: number) {
        const where: Prisma.SongAudioWhereInput = { userId };
        return prisma.$transaction([
            prisma.songAudio.findMany({
                where,
                select: UPLOAD_SELECT,
                orderBy: [{ createdAt: "desc" }, { id: "asc" }],
                skip,
                take,
            }),
            prisma.songAudio.count({ where }),
        ]);
    }

    /** A song has at most one primary audio. */
    static clearPrimary(songId: string, db: DbClient = prisma) {
        return db.songAudio.updateMany({ where: { songId, isPrimary: true }, data: { isPrimary: false } });
    }

    static create(data: Prisma.SongAudioUncheckedCreateInput, db: DbClient = prisma) {
        return db.songAudio.create({ data, select: UPLOAD_SELECT });
    }

    static transaction<T>(handler: (db: Prisma.TransactionClient) => Promise<T>) {
        return prisma.$transaction(handler);
    }
}
