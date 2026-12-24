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

    static findOwnAudio(userId: string, id: string, db: DbClient = prisma) {
        return db.songAudio.findFirst({ where: { id, userId }, select: { id: true, assetId: true } });
    }

    /** Also takes the audio out of every playlist (cascade); listening history belongs to the song and stays. */
    static delete(id: string, db: DbClient = prisma) {
        return db.songAudio.delete({ where: { id }, select: { id: true } });
    }

    static transaction<T>(handler: (db: Prisma.TransactionClient) => Promise<T>) {
        return prisma.$transaction(handler);
    }
}
