import {
    AUDIO_KINDS,
    type AudioKind,
    type ZodValidationListLibrary,
    type ZodValidationListListeningHistory,
    type ZodValidationRecordListen,
} from "@workspace/shared/schema/music";
import { toSongDownloadUrl } from "@/server/modules/media/media.songLink";
import { isUniqueViolation, musicError, toAudioStreamUrl, toNumberBytes, toTrackTitle, type MusicActor } from "../music.utils";
import {
    MusicLibraryRepository as Repo,
    type LibraryAudioRow,
    type ListeningHistoryRow,
} from "./library.repository";
import type {
    LibraryAudioDto,
    LibraryAudioListDto,
    LibraryStatsDto,
    ListeningHistoryDto,
    ListeningHistoryListDto,
} from "./library.type";

const toAudioDto = (row: LibraryAudioRow, userId: string): LibraryAudioDto => ({
    id: row.id,
    kind: row.kind,
    title: toTrackTitle(row),
    fileName: row.asset.fileName,
    mimeType: row.asset.mimeType,
    sizeBytes: toNumberBytes(row.asset.sizeBytes),
    durationSeconds: row.asset.durationSeconds,
    isPrimary: row.isPrimary,
    versionNumber: row.version?.versionNumber ?? null,
    createdAt: row.createdAt.toISOString(),
    streamUrl: toAudioStreamUrl(row.asset.storageKey),
    downloadUrl: toSongDownloadUrl(userId, row.asset.id),
    song: row.song,
});

const toHistoryDto = (row: ListeningHistoryRow): ListeningHistoryDto => ({
    id: row.id,
    status: row.status,
    startedAt: row.startedAt.toISOString(),
    lastPosition: row.lastPosition,
    listenedSeconds: row.duration,
    completionRate: Math.round(row.completionRate),
    source: row.source,
    song: row.song,
});

/** Percentage of the track reached, 0–100. A completed listen always counts as 100. */
const completionRate = (status: ZodValidationRecordListen["status"], position: number, length: number | null) => {
    if (status === "COMPLETED") return 100;
    if (!length || length <= 0) return 0;
    return Math.min(100, Math.max(0, (position / length) * 100));
};

export class MusicLibraryServices {
    static async list(actor: MusicActor, input: ZodValidationListLibrary): Promise<LibraryAudioListDto> {
        const [rows, total] = await Repo.findAudios(
            actor.userId,
            { kind: input.kind, search: input.search, songId: input.songId, folderId: input.folderId },
            input.sort,
            (input.page - 1) * input.limit,
            input.limit
        );
        return { items: rows.map((row) => toAudioDto(row, actor.userId)), total, page: input.page, limit: input.limit };
    }

    static async stats(actor: MusicActor): Promise<LibraryStatsDto> {
        const [byKind, songsWithAudio, duration, totalListens] = await Promise.all([
            Repo.countAudiosByKind(actor.userId),
            Repo.countSongsWithAudio(actor.userId),
            Repo.sumDuration(actor.userId),
            Repo.countListens(actor.userId),
        ]);

        const kindCounts = Object.fromEntries(AUDIO_KINDS.map((kind) => [kind, 0])) as Record<AudioKind, number>;
        for (const row of byKind) kindCounts[row.kind] = row._count._all;

        return {
            totalAudios: Object.values(kindCounts).reduce((sum, n) => sum + n, 0),
            songsWithAudio,
            totalDurationSeconds: duration._sum.durationSeconds ?? 0,
            totalListens,
            kindCounts,
        };
    }

    static async history(actor: MusicActor, input: ZodValidationListListeningHistory): Promise<ListeningHistoryListDto> {
        const [rows, total] = await Repo.findHistory(actor.userId, (input.page - 1) * input.limit, input.limit);
        return { items: rows.map(toHistoryDto), total, page: input.page, limit: input.limit };
    }

    /**
     * Saves a listen. With a `listenId` the player can save it again while the song goes on:
     * the same row is continued, so one listen is never counted twice.
     */
    static async recordListen(actor: MusicActor, input: ZodValidationRecordListen): Promise<ListeningHistoryDto> {
        // The audio must belong to the caller; the song id is taken from the database, never from the client.
        const audio = await Repo.findAudioById(actor.userId, input.audioId);
        if (!audio) return musicError(actor, "audioNotFound", "NOT_FOUND");

        const length = audio.asset.durationSeconds;
        const lastPosition = length ? Math.min(input.lastPosition, length) : input.lastPosition;
        const endedAt = new Date();

        const progress = {
            status: input.status,
            endedAt,
            lastPosition,
            duration: input.listenedSeconds,
            completionRate: completionRate(input.status, lastPosition, length),
        };
        /** The listen after this save, or null when it is not one of the caller's yet. */
        const continued = async (listenId: string) => {
            await Repo.continueListen(actor.userId, audio.songId, listenId, progress);
            // Also when nothing was updated: a save that arrives late must not undo a newer one.
            return Repo.findListen(actor.userId, audio.songId, listenId);
        };

        const saved = input.listenId ? await continued(input.listenId) : null;
        if (saved) return toHistoryDto(saved);

        try {
            const row = await Repo.createHistory({
                ...(input.listenId ? { id: input.listenId } : {}),
                userId: actor.userId,
                songId: audio.songId,
                startedAt: new Date(endedAt.getTime() - input.listenedSeconds * 1000),
                ...progress,
                source: input.source,
                device: "WEB",
            });
            return toHistoryDto(row);
        } catch (error) {
            if (!input.listenId || !isUniqueViolation(error)) throw error;
            // Another save made it meanwhile, or the id belongs to someone else.
            const other = await continued(input.listenId);
            if (!other) return musicError(actor, "historyNotFound", "NOT_FOUND");
            return toHistoryDto(other);
        }
    }
}
