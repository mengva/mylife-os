import type { ZodValidationCreateSongVersion } from "@workspace/shared/schema/music";
import { isUniqueViolation, musicError, toNumberBytes, type MusicActor } from "../music.utils";
import { normalizeLyrics, toCoverThumbnailUrl } from "../songs/songs.services";
import { MusicVersionsRepository as Repo, type SongVersionsRow } from "./versions.repository";
import type { SongVersionDto, SongVersionsDto } from "./versions.type";

const toVersionDto = (row: SongVersionsRow["versions"][number]): SongVersionDto => ({
    id: row.id,
    versionNumber: row.versionNumber,
    lyrics: row.lyrics,
    note: row.note,
    createdAt: row.createdAt.toISOString(),
    audios: row.audios.map((audio) => ({
        id: audio.id,
        kind: audio.kind,
        title: audio.title?.trim() || audio.asset.fileName,
        durationSeconds: audio.asset.durationSeconds,
        sizeBytes: toNumberBytes(audio.asset.sizeBytes),
    })),
});

export class MusicVersionsServices {
    static async list(actor: MusicActor, songId: string): Promise<SongVersionsDto> {
        const row = await Repo.findSongVersions(actor.userId, songId);
        if (!row) return musicError(actor, "songNotFound", "NOT_FOUND");
        return {
            song: { id: row.id, title: row.title, styles: row.styles, coverUrl: toCoverThumbnailUrl(row.coverAsset) },
            versions: row.versions.map(toVersionDto),
        };
    }

    /** Saves lyrics as the song's next version. Earlier versions never change. */
    static async create(
        actor: MusicActor,
        input: ZodValidationCreateSongVersion
    ): Promise<{ id: string; versionNumber: number }> {
        const lyrics = normalizeLyrics(input.lyrics);
        try {
            return await Repo.transaction(async (db) => {
                const song = await Repo.findLatest(actor.userId, input.songId, db);
                if (!song) return musicError(actor, "songNotFound", "NOT_FOUND");
                const latest = song.versions[0];
                if (latest?.lyrics === lyrics) return musicError(actor, "versionUnchanged", "CONFLICT");

                const version = await Repo.create(
                    { songId: song.id, versionNumber: (latest?.versionNumber ?? 0) + 1, lyrics, note: input.note || null },
                    db
                );
                await Repo.touchSong(song.id, db);
                return version;
            });
        } catch (error) {
            // Two saves at the same time took the same number; the second one is refused.
            if (isUniqueViolation(error)) return musicError(actor, "versionConflict", "CONFLICT");
            throw error;
        }
    }
}
