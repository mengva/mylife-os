import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

type DbClient = Prisma.TransactionClient | typeof prisma;

/** A song with its latest lyrics version and how many versions and audio files it has. */
const SONG_SELECT = {
    id: true,
    title: true,
    styles: true,
    isFavorite: true,
    createdAt: true,
    updatedAt: true,
    versions: {
        select: { versionNumber: true, lyrics: true, createdAt: true },
        orderBy: { versionNumber: "desc" },
        take: 1,
    },
    _count: { select: { versions: true, audios: true } },
    coverAsset: { select: { id: true, storageKey: true } },
    folder: { select: { id: true, name: true } },
} satisfies Prisma.SongSelect;

export type SongRow = Prisma.SongGetPayload<{ select: typeof SONG_SELECT }>;

export interface SongWriteData {
    title: string;
    styles: string[];
    lyrics: string;
    /** null or left out = in no folder. */
    folderId?: string | null;
}

/**
 * Song.genre holds the styles as one line, so the music library (which shows the
 * genre) and the search keep working with several styles.
 */
export const stylesSummary = (styles: string[]): string | null => (styles.length > 0 ? styles.join(", ") : null);

export class MusicSongsRepository {
    static findSongs(userId: string, filter: { search?: string; favoritesOnly?: boolean; folderId?: string }, skip: number, take: number) {
        const term = filter.search?.trim();
        const where: Prisma.SongWhereInput = {
            userId,
            ...(filter.favoritesOnly ? { isFavorite: true } : {}),
            ...(filter.folderId ? { folderId: filter.folderId } : {}),
            ...(term
                ? {
                    OR: [
                        { title: { contains: term, mode: "insensitive" } },
                        { genre: { contains: term, mode: "insensitive" } },
                        { versions: { some: { lyrics: { contains: term, mode: "insensitive" } } } },
                    ],
                }
                : {}),
        };
        return prisma.$transaction([
            prisma.song.findMany({
                where,
                select: SONG_SELECT,
                orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
                skip,
                take,
            }),
            prisma.song.count({ where }),
        ]);
    }

    /** The caller's song, or null when it does not exist or belongs to someone else. */
    static findById(userId: string, id: string, db: DbClient = prisma) {
        return db.song.findFirst({ where: { id, userId }, select: SONG_SELECT });
    }

    /** The caller's folder, or null when it does not exist or belongs to someone else. */
    static findOwnFolder(userId: string, id: string, db: DbClient = prisma) {
        return db.songFolder.findFirst({ where: { id, userId }, select: { id: true } });
    }

    /** Creates a song with its lyrics as version 1. */
    static create(userId: string, data: SongWriteData, db: DbClient = prisma) {
        return db.song.create({
            data: {
                userId,
                title: data.title,
                styles: data.styles,
                genre: stylesSummary(data.styles),
                folderId: data.folderId ?? null,
                versions: { create: { versionNumber: 1, lyrics: data.lyrics } },
            },
            select: SONG_SELECT,
        });
    }

    /** Updates name, styles and folder, and always moves updatedAt (also when only the lyrics changed). */
    static update(id: string, data: { title?: string; styles?: string[]; folderId?: string | null }, db: DbClient = prisma) {
        return db.song.update({
            where: { id },
            data: {
                ...(data.title !== undefined ? { title: data.title } : {}),
                ...(data.styles !== undefined ? { styles: data.styles, genre: stylesSummary(data.styles) } : {}),
                ...(data.folderId !== undefined ? { folderId: data.folderId } : {}),
                updatedAt: new Date(),
            },
            select: SONG_SELECT,
        });
    }

    /** Sets (or with null removes) the cover image. */
    static setCover(id: string, coverAssetId: string | null, db: DbClient = prisma) {
        return db.song.update({ where: { id }, data: { coverAssetId, updatedAt: new Date() }, select: SONG_SELECT });
    }

    /**
     * Gives the song a heart or takes it away. `updatedAt` is written back as it was: the songs are
     * sorted by their last change, and a heart does not change the song.
     */
    static setFavorite(song: { id: string; updatedAt: Date }, isFavorite: boolean, db: DbClient = prisma) {
        return db.song.update({ where: { id: song.id }, data: { isFavorite, updatedAt: song.updatedAt }, select: SONG_SELECT });
    }

    static createVersion(songId: string, versionNumber: number, lyrics: string, db: DbClient = prisma) {
        return db.songVersion.create({ data: { songId, versionNumber, lyrics } });
    }

    /** `timeoutMs`: an import writes up to SONG_IMPORT_MAX_SONGS songs, more than the default 5 s allows on a slow link. */
    static transaction<T>(handler: (db: Prisma.TransactionClient) => Promise<T>, timeoutMs = 5_000) {
        return prisma.$transaction(handler, { timeout: timeoutMs, maxWait: 5_000 });
    }
}
