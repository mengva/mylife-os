import type {
    ZodValidationConfirmAudioUpload,
    ZodValidationCreateAudioUpload,
    ZodValidationListUploads,
} from "@workspace/shared/schema/music";
import { MediaServices } from "@/server/modules/media/media.services";
import type { MediaUploadDto } from "@/server/modules/media/media.type";
import { musicError, toNumberBytes, type MusicActor } from "../music.utils";
import { toCoverThumbnailUrl } from "../songs/songs.services";
import { MusicUploadRepository as Repo, type UploadRow } from "./upload.repository";
import type { UploadedAudioDto, UploadedAudioListDto } from "./upload.type";

const toUploadDto = (row: UploadRow): UploadedAudioDto => ({
    id: row.id,
    kind: row.kind,
    title: row.title?.trim() || row.asset.fileName,
    sizeBytes: toNumberBytes(row.asset.sizeBytes),
    durationSeconds: row.asset.durationSeconds,
    isPrimary: row.isPrimary,
    versionNumber: row.version?.versionNumber ?? null,
    createdAt: row.createdAt.toISOString(),
    song: { id: row.song.id, title: row.song.title, coverUrl: toCoverThumbnailUrl(row.song.coverAsset) },
});

export class MusicUploadServices {
    /** Step 1: a signed upload; the browser sends the file straight to storage. */
    static createUpload(actor: MusicActor, input: ZodValidationCreateAudioUpload): Promise<MediaUploadDto> {
        return MediaServices.createAudioUpload(actor, input);
    }

    /** Step 2: checks the stored file and adds it to the caller's song. */
    static async confirm(actor: MusicActor, input: ZodValidationConfirmAudioUpload): Promise<UploadedAudioDto> {
        if (!(await Repo.findOwnSong(actor.userId, input.songId))) return musicError(actor, "songNotFound", "NOT_FOUND");
        if (input.versionId && !(await Repo.findVersion(input.songId, input.versionId))) {
            return musicError(actor, "versionNotFound", "NOT_FOUND");
        }

        // Network call to storage: done before the transaction, so no row stays locked meanwhile.
        const ready = await MediaServices.verifyUpload(actor, input.assetId, "SONG_AUDIO");

        return Repo.transaction(async (db) => {
            // The song may have been deleted while storage was asked.
            if (!(await Repo.findOwnSong(actor.userId, input.songId, db))) return musicError(actor, "songNotFound", "NOT_FOUND");
            await MediaServices.markReady(input.assetId, ready, db);
            if (input.isPrimary) await Repo.clearPrimary(input.songId, db);
            const row = await Repo.create(
                {
                    userId: actor.userId,
                    songId: input.songId,
                    versionId: input.versionId ?? null,
                    assetId: input.assetId,
                    kind: input.kind,
                    title: input.title || null,
                    isPrimary: input.isPrimary,
                },
                db
            );
            return toUploadDto(row);
        });
    }

    static async recent(actor: MusicActor, input: ZodValidationListUploads): Promise<UploadedAudioListDto> {
        const [rows, total] = await Repo.findRecent(actor.userId, (input.page - 1) * input.limit, input.limit);
        return { items: rows.map(toUploadDto), total, page: input.page, limit: input.limit };
    }

    /** Deletes an audio file of the caller; its stored file is removed later by the media clean-up. */
    static remove(actor: MusicActor, id: string): Promise<{ id: string }> {
        return Repo.transaction(async (db) => {
            const audio = await Repo.findOwnAudio(actor.userId, id, db);
            if (!audio) return musicError(actor, "audioNotFound", "NOT_FOUND");
            await Repo.delete(audio.id, db);
            await MediaServices.release([audio.assetId], db);
            return { id: audio.id };
        });
    }
}
