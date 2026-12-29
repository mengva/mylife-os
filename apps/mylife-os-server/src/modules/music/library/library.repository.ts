import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";
import type { AudioKind, LibrarySort, ListenEndStatus } from "@workspace/shared/schema/music";

const AUDIO_SELECT = {
    id: true,
    kind: true,
    title: true,
    // The file: name, type, size, duration and where it is stored.
    asset: { select: { id: true, fileName: true, storageKey: true, mimeType: true, sizeBytes: true, durationSeconds: true } },
    isPrimary: true,
    createdAt: true,
    versionId: true,
    song: { select: { id: true, title: true, genre: true } },
    version: { select: { versionNumber: true } },
} satisfies Prisma.SongAudioSelect;

export type LibraryAudioRow = Prisma.SongAudioGetPayload<{ select: typeof AUDIO_SELECT }>;

const HISTORY_SELECT = {
    id: true,
    status: true,
    startedAt: true,
    lastPosition: true,
    duration: true,
    completionRate: true,
    source: true,
    song: { select: { id: true, title: true, genre: true } },
} satisfies Prisma.ListeningHistorySelect;

export type ListeningHistoryRow = Prisma.ListeningHistoryGetPayload<{ select: typeof HISTORY_SELECT }>;

const ORDER_BY: Record<LibrarySort, Prisma.SongAudioOrderByWithRelationInput[]> = {
    newest: [{ createdAt: "desc" }, { id: "asc" }],
    title: [{ title: { sort: "asc", nulls: "last" } }, { song: { title: "asc" } }, { id: "asc" }],
    longest: [{ asset: { durationSeconds: { sort: "desc", nulls: "last" } } }, { createdAt: "desc" }, { id: "asc" }],
};

export class MusicLibraryRepository {
    // ----- audio files -----

    static findAudios(
        userId: string,
        filter: { kind?: AudioKind; search?: string; songId?: string; folderId?: string },
        sort: LibrarySort,
        skip: number,
        take: number
    ) {
        const search = filter.search?.trim();
        const where: Prisma.SongAudioWhereInput = {
            userId,
            ...(filter.kind ? { kind: filter.kind } : {}),
            ...(filter.songId ? { songId: filter.songId } : {}),
            ...(filter.folderId ? { song: { folderId: filter.folderId } } : {}),
            ...(search
                ? {
                    OR: [
                        { title: { contains: search, mode: "insensitive" } },
                        { asset: { fileName: { contains: search, mode: "insensitive" } } },
                        { song: { title: { contains: search, mode: "insensitive" } } },
                    ],
                }
                : {}),
        };
        return prisma.$transaction([
            prisma.songAudio.findMany({ where, select: AUDIO_SELECT, orderBy: ORDER_BY[sort], skip, take }),
            prisma.songAudio.count({ where }),
        ]);
    }

    static findAudioById(userId: string, id: string) {
        return prisma.songAudio.findFirst({
            where: { id, userId },
            select: { id: true, songId: true, asset: { select: { durationSeconds: true } } },
        });
    }

    // ----- stats -----

    static countAudiosByKind(userId: string) {
        return prisma.songAudio.groupBy({ by: ["kind"], where: { userId }, _count: { _all: true } });
    }

    static countSongsWithAudio(userId: string) {
        return prisma.songAudio
            .groupBy({ by: ["songId"], where: { userId } })
            .then((rows) => rows.length);
    }

    static sumDuration(userId: string) {
        // The duration is on the file (media_assets) of each of the user's song audios.
        return prisma.mediaAsset.aggregate({ where: { songAudio: { is: { userId } } }, _sum: { durationSeconds: true } });
    }

    static countListens(userId: string) {
        return prisma.listeningHistory.count({ where: { userId } });
    }

    // ----- listening history -----

    static findHistory(userId: string, skip: number, take: number) {
        const where: Prisma.ListeningHistoryWhereInput = { userId };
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

    /** A listen of the caller to this song. */
    static findListen(userId: string, songId: string, id: string) {
        return prisma.listeningHistory.findFirst({ where: { id, userId, songId }, select: HISTORY_SELECT });
    }

    /** Continues a listen; count is 0 when it does not exist, or already has more than `duration`. */
    static continueListen(
        userId: string,
        songId: string,
        id: string,
        data: { status: ListenEndStatus; endedAt: Date; lastPosition: number; duration: number; completionRate: number }
    ) {
        return prisma.listeningHistory.updateMany({
            where: { id, userId, songId, duration: { lte: data.duration } },
            data,
        });
    }

    static createHistory(data: Prisma.ListeningHistoryUncheckedCreateInput) {
        return prisma.listeningHistory.create({ data, select: HISTORY_SELECT });
    }
}
