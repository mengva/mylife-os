import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

type DbClient = Prisma.TransactionClient | typeof prisma;

const SONG_VERSIONS_SELECT = {
    id: true,
    title: true,
    styles: true,
    coverAsset: { select: { storageKey: true } },
    versions: {
        select: {
            id: true,
            versionNumber: true,
            lyrics: true,
            note: true,
            createdAt: true,
            audios: {
                select: {
                    id: true,
                    kind: true,
                    title: true,
                    asset: { select: { fileName: true, durationSeconds: true, sizeBytes: true } },
                },
                orderBy: [{ createdAt: "desc" }, { id: "asc" }],
            },
        },
        orderBy: { versionNumber: "desc" },
    },
} satisfies Prisma.SongSelect;

export type SongVersionsRow = Prisma.SongGetPayload<{ select: typeof SONG_VERSIONS_SELECT }>;

export class MusicVersionsRepository {
    /** The caller's song with all its versions, or null when it does not exist or belongs to someone else. */
    static findSongVersions(userId: string, songId: string) {
        return prisma.song.findFirst({ where: { id: songId, userId }, select: SONG_VERSIONS_SELECT });
    }

    /** The caller's song with only its latest version. */
    static findLatest(userId: string, songId: string, db: DbClient = prisma) {
        return db.song.findFirst({
            where: { id: songId, userId },
            select: {
                id: true,
                versions: { select: { versionNumber: true, lyrics: true }, orderBy: { versionNumber: "desc" }, take: 1 },
            },
        });
    }

    static create(data: { songId: string; versionNumber: number; lyrics: string; note: string | null }, db: DbClient = prisma) {
        return db.songVersion.create({ data, select: { id: true, versionNumber: true } });
    }

    /** The song list is sorted by the last change, and a new version is a change. */
    static touchSong(id: string, db: DbClient = prisma) {
        return db.song.update({ where: { id }, data: { updatedAt: new Date() }, select: { id: true } });
    }

    static transaction<T>(handler: (db: Prisma.TransactionClient) => Promise<T>) {
        return prisma.$transaction(handler);
    }
}
