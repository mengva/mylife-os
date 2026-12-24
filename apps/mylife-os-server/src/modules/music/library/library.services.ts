import {
    AUDIO_KINDS,
    type AudioKind,
    type ZodValidationListLibrary,
    type ZodValidationListListeningHistory,
    type ZodValidationRecordListen,
} from "@workspace/shared/schema/music";
import { musicError, toAudioStreamUrl, toNumberBytes, type MusicActor } from "../music.utils";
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

const toAudioDto = (row: LibraryAudioRow): LibraryAudioDto => ({
    id: row.id,
    kind: row.kind,
    title: row.title?.trim() || row.fileName,
    fileName: row.fileName,
    mimeType: row.mimeType,
    sizeBytes: toNumberBytes(row.sizeBytes),
    durationSeconds: row.durationSeconds,
    isPrimary: row.isPrimary,
    versionNumber: row.version?.versionNumber ?? null,
    createdAt: row.createdAt.toISOString(),
    // The file comes from media_assets; row.storageKey is a legacy copy.
    streamUrl: toAudioStreamUrl(row.asset.storageKey),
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
            { kind: input.kind, search: input.search },
            input.sort,
            (input.page - 1) * input.limit,
            input.limit
        );
        return { items: rows.map(toAudioDto), total, page: input.page, limit: input.limit };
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

    static async recordListen(actor: MusicActor, input: ZodValidationRecordListen): Promise<ListeningHistoryDto> {
        // The audio must belong to the caller; the song id is taken from the database, never from the client.
        const audio = await Repo.findAudioById(actor.userId, input.audioId);
        if (!audio) return musicError(actor, "audioNotFound", "NOT_FOUND");

        const length = audio.durationSeconds;
        const lastPosition = length ? Math.min(input.lastPosition, length) : input.lastPosition;
        const endedAt = new Date();

        const row = await Repo.createHistory({
            userId: actor.userId,
            songId: audio.songId,
            status: input.status,
            startedAt: new Date(endedAt.getTime() - input.listenedSeconds * 1000),
            endedAt,
            lastPosition,
            duration: input.listenedSeconds,
            completionRate: completionRate(input.status, lastPosition, length),
            source: input.source,
            device: "WEB",
        });
        return toHistoryDto(row);
    }
}
