import {
    SONG_TITLE_MAX_LENGTH,
    type ZodValidationConfirmAudioUpload,
    type ZodValidationCreateAudioUpload,
    type ZodValidationListUploads,
} from "@workspace/shared/schema/music";
import type { Prisma } from "@/server/generated/client";
import { MediaServices } from "@/server/modules/media/media.services";
import type { MediaUploadDto } from "@/server/modules/media/media.type";
import { TrashServices } from "@/server/modules/settings/trash/trash.services";
import { musicError, toNumberBytes, type MusicActor } from "../music.utils";
import { toCoverThumbnailUrl } from "../songs/songs.services";
import { MusicUploadRepository as Repo, type UploadRow } from "./upload.repository";
import type { UploadedAudioDto, UploadedAudioListDto } from "./upload.type";

/** "My demo.mp3" -> "My demo": the name of a song made from a file. */
export const songTitleOfFile = (fileName: string): string => {
    const name = fileName.replace(/\.[^.]*$/, "").trim() || fileName;
    // Never cut an emoji in half.
    return name.slice(0, SONG_TITLE_MAX_LENGTH).replace(/[\uD800-\uDBFF]$/, "").trim();
};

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

    /**
     * Step 2: checks the stored file and adds it to the caller's song. Without a song it gets a new one,
     * named after the title or the file. The song and its audio are saved together: a file that is
     * refused leaves no empty song behind.
     */
    static async confirm(actor: MusicActor, input: ZodValidationConfirmAudioUpload): Promise<UploadedAudioDto> {
        if (input.songId && !(await Repo.findOwnSong(actor.userId, input.songId))) return musicError(actor, "songNotFound", "NOT_FOUND");
        if (input.versionId && !(input.songId && (await Repo.findVersion(input.songId, input.versionId)))) {
            return musicError(actor, "versionNotFound", "NOT_FOUND");
        }

        // Network call to storage: done before the transaction, so no row stays locked meanwhile.
        const ready = await MediaServices.verifyUpload(actor, input.assetId, "SONG_AUDIO");

        return Repo.transaction(async (db) => {
            // The song may have been deleted while storage was asked.
            if (input.songId && !(await Repo.findOwnSong(actor.userId, input.songId, db))) return musicError(actor, "songNotFound", "NOT_FOUND");
            await MediaServices.markReady(input.assetId, ready, db);
            const songId = input.songId ?? (await this.createSongFor(actor, input, db));
            if (input.songId && input.isPrimary) await Repo.clearPrimary(input.songId, db);
            const row = await Repo.create(
                {
                    userId: actor.userId,
                    songId,
                    versionId: input.versionId ?? null,
                    assetId: input.assetId,
                    kind: input.kind,
                    title: input.title || null,
                    // The only audio of a new song is its primary one.
                    isPrimary: input.isPrimary || !input.songId,
                },
                db
            );
            return toUploadDto(row);
        });
    }

    private static async createSongFor(
        actor: MusicActor,
        input: ZodValidationConfirmAudioUpload,
        db: Prisma.TransactionClient
    ): Promise<string> {
        const file = await Repo.findFileName(actor.userId, input.assetId, db);
        if (!file) return musicError(actor, "audioNotFound", "NOT_FOUND");
        const song = await Repo.createSong(actor.userId, input.title || songTitleOfFile(file.fileName), db);
        return song.id;
    }

    static async recent(actor: MusicActor, input: ZodValidationListUploads): Promise<UploadedAudioListDto> {
        const [rows, total] = await Repo.findRecent(actor.userId, (input.page - 1) * input.limit, input.limit);
        return { items: rows.map(toUploadDto), total, page: input.page, limit: input.limit };
    }

    /** Moves an audio file to the trash (restorable for TRASH_RETENTION_DAYS); `trashItemId` lets the client offer "Undo". */
    static async remove(actor: MusicActor, id: string): Promise<{ id: string; trashItemId: string }> {
        const trashItemId = await TrashServices.trash(actor.userId, "audio", id);
        if (!trashItemId) return musicError(actor, "audioNotFound", "NOT_FOUND");
        return { id, trashItemId };
    }
}
