import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

type DbClient = Prisma.TransactionClient | typeof prisma;

const PLAYLIST_SELECT = {
    id: true,
    name: true,
    description: true,
    items: {
        select: {
            audioId: true,
            audio: {
                select: {
                    kind: true,
                    title: true,
                    asset: { select: { fileName: true, durationSeconds: true } },
                    song: { select: { id: true, title: true, coverAsset: { select: { storageKey: true } } } },
                },
            },
        },
        orderBy: [{ position: "asc" }, { id: "asc" }],
    },
} satisfies Prisma.PlaylistSelect;

export type PlaylistRow = Prisma.PlaylistGetPayload<{ select: typeof PLAYLIST_SELECT }>;

export class MusicPlaylistsRepository {
    static findAll(userId: string) {
        return prisma.playlist.findMany({
            where: { userId },
            select: PLAYLIST_SELECT,
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        });
    }

    /** The caller's playlist, or null when it does not exist or belongs to someone else. */
    static findById(userId: string, id: string) {
        return prisma.playlist.findFirst({ where: { id, userId }, select: PLAYLIST_SELECT });
    }

    static findByName(userId: string, name: string) {
        return prisma.playlist.findFirst({
            where: { userId, name: { equals: name, mode: "insensitive" } },
            select: { id: true },
        });
    }

    static create(data: { userId: string; name: string; description: string | null }) {
        return prisma.playlist.create({ data, select: { id: true, name: true } });
    }

    /** Deletes the caller's playlist with its items (the audio files stay). */
    static delete(userId: string, id: string) {
        return prisma.playlist.deleteMany({ where: { id, userId } });
    }

    /**
     * First step of every change to the items: checks the owner, moves updatedAt and locks the
     * playlist row, so changes to one playlist run one after the other and positions stay unique.
     * count is 0 when the playlist is not the caller's.
     */
    static lock(userId: string, id: string, db: Prisma.TransactionClient) {
        return db.playlist.updateMany({ where: { id, userId }, data: { updatedAt: new Date() } });
    }

    static findOwnAudio(userId: string, audioId: string, db: DbClient = prisma) {
        return db.songAudio.findFirst({ where: { id: audioId, userId }, select: { id: true } });
    }

    static findItem(playlistId: string, audioId: string, db: DbClient = prisma) {
        return db.playlistItem.findUnique({
            where: { playlistId_audioId: { playlistId, audioId } },
            select: { id: true, position: true },
        });
    }

    /** Number of items and the highest position. */
    static async itemsInfo(playlistId: string, db: DbClient = prisma) {
        const { _count, _max } = await db.playlistItem.aggregate({
            where: { playlistId },
            _count: { _all: true },
            _max: { position: true },
        });
        return { count: _count._all, lastPosition: _max.position ?? -1 };
    }

    static addItem(playlistId: string, audioId: string, position: number, db: DbClient = prisma) {
        return db.playlistItem.create({ data: { playlistId, audioId, position }, select: { id: true } });
    }

    static deleteItem(playlistId: string, audioId: string, db: DbClient = prisma) {
        return db.playlistItem.deleteMany({ where: { playlistId, audioId } });
    }

    /** The item just before or after a position (removed items leave gaps, so not simply ±1). */
    static findNeighbour(playlistId: string, position: number, direction: "UP" | "DOWN", db: DbClient = prisma) {
        return db.playlistItem.findFirst({
            where: { playlistId, position: direction === "UP" ? { lt: position } : { gt: position } },
            select: { id: true, position: true },
            orderBy: { position: direction === "UP" ? "desc" : "asc" },
        });
    }

    static setPosition(id: string, position: number, db: DbClient = prisma) {
        return db.playlistItem.update({ where: { id }, data: { position }, select: { id: true } });
    }

    static transaction<T>(handler: (db: Prisma.TransactionClient) => Promise<T>) {
        return prisma.$transaction(handler);
    }
}
