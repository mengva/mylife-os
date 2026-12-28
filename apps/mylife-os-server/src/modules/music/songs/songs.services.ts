import type {
    ZodValidationCreateSong,
    ZodValidationImportSongs,
    ZodValidationListSongs,
    ZodValidationSetSongCover,
    ZodValidationSetSongFavorite,
    ZodValidationUpdateSong,
} from "@workspace/shared/schema/music";
import type { Prisma } from "@/server/generated/client";
import { MediaServices } from "@/server/modules/media/media.services";
import { MediaStorage } from "@/server/modules/media/media.storage";
import { TrashServices } from "@/server/modules/settings/trash/trash.services";
import { musicError, type MusicActor } from "../music.utils";
import { MusicSongsRepository as Repo, type SongRow, type SongWriteData } from "./songs.repository";
import type { SongCoverDto, SongDetailDto, SongImportDto, SongListDto, SongSummaryDto } from "./songs.type";

/** Cover sizes in px (squares, cropped by storage). */
export const COVER_THUMBNAIL_SIZE = 160;
export const COVER_SIZE = 640;

/** Characters of the latest lyrics shown in the song list. */
export const LYRICS_PREVIEW_LENGTH = 160;

/** An import of many songs may take longer than one write. */
const IMPORT_TIMEOUT_MS = 30_000;

/** Windows and old Mac line breaks become "\n", so versions compare and display the same everywhere. */
export const normalizeLyrics = (lyrics: string): string => lyrics.replace(/\r\n?/g, "\n").trim();


const latestOf = (row: SongRow) => row.versions[0];

/** Small cover of a song, for lists; null when it has none. */
export const toCoverThumbnailUrl = (coverAsset: { storageKey: string } | null): string | null =>
    coverAsset ? MediaStorage.imageUrl(coverAsset.storageKey, COVER_THUMBNAIL_SIZE) : null;

const toCoverDto = (row: SongRow): SongCoverDto | null =>
    row.coverAsset
        ? {
            assetId: row.coverAsset.id,
            thumbnailUrl: MediaStorage.imageUrl(row.coverAsset.storageKey, COVER_THUMBNAIL_SIZE),
            url: MediaStorage.imageUrl(row.coverAsset.storageKey, COVER_SIZE),
        }
        : null;

export const toLyricsPreview = (lyrics: string): string => {
    const flat = lyrics.replace(/\s*\n\s*/g, " / ").trim();
    return flat.length > LYRICS_PREVIEW_LENGTH ? `${flat.slice(0, LYRICS_PREVIEW_LENGTH).trimEnd()}…` : flat;
};

const toSummaryDto = (row: SongRow): SongSummaryDto => ({
    id: row.id,
    title: row.title,
    styles: row.styles,
    lyricsPreview: toLyricsPreview(latestOf(row)?.lyrics ?? ""),
    cover: toCoverDto(row),
    folder: row.folder,
    isFavorite: row.isFavorite,
    versionCount: row._count.versions,
    updatedAt: row.updatedAt.toISOString(),
});

const toDetailDto = (row: SongRow): SongDetailDto => ({
    id: row.id,
    title: row.title,
    styles: row.styles,
    lyrics: latestOf(row)?.lyrics ?? "",
    cover: toCoverDto(row),
    folder: row.folder,
    isFavorite: row.isFavorite,
    versionNumber: latestOf(row)?.versionNumber ?? 0,
    versionCount: row._count.versions,
    audioCount: row._count.audios,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
});

const toWriteData = (input: ZodValidationCreateSong): SongWriteData => ({
    title: input.title.trim(),
    // The schema already trimmed the styles and dropped empty and repeated ones.
    styles: input.styles,
    lyrics: normalizeLyrics(input.lyrics),
    folderId: input.folderId,
});

/** A song only goes into a folder of the caller. */
const checkFolder = async (actor: MusicActor, folderId: string | null | undefined, db?: Prisma.TransactionClient) => {
    if (folderId && !(await Repo.findOwnFolder(actor.userId, folderId, db))) musicError(actor, "folderNotFound", "NOT_FOUND");
};

export class MusicSongsServices {
    static async list(actor: MusicActor, input: ZodValidationListSongs): Promise<SongListDto> {
        const [rows, total] = await Repo.findSongs(
            actor.userId,
            { search: input.search, favoritesOnly: input.favoritesOnly, folderId: input.folderId },
            (input.page - 1) * input.limit,
            input.limit
        );
        return { items: rows.map(toSummaryDto), total, page: input.page, limit: input.limit };
    }

    static async get(actor: MusicActor, id: string): Promise<SongDetailDto> {
        const row = await Repo.findById(actor.userId, id);
        if (!row) return musicError(actor, "songNotFound", "NOT_FOUND");
        return toDetailDto(row);
    }

    static async create(actor: MusicActor, input: ZodValidationCreateSong): Promise<SongDetailDto> {
        await checkFolder(actor, input.folderId);
        return toDetailDto(await Repo.create(actor.userId, toWriteData(input)));
    }

    /** Name, styles and folder are changed in place; lyrics that differ from the latest version become a new version. */
    static update(actor: MusicActor, input: ZodValidationUpdateSong): Promise<SongDetailDto> {
        return Repo.transaction(async (db) => {
            const current = await Repo.findById(actor.userId, input.id, db);
            if (!current) return musicError(actor, "songNotFound", "NOT_FOUND");

            await checkFolder(actor, input.folderId, db);

            const latest = latestOf(current);
            const lyrics = input.lyrics === undefined ? undefined : normalizeLyrics(input.lyrics);
            if (lyrics !== undefined && lyrics !== latest?.lyrics) {
                await Repo.createVersion(current.id, (latest?.versionNumber ?? 0) + 1, lyrics, db);
            }

            const row = await Repo.update(
                current.id,
                { title: input.title?.trim(), styles: input.styles, folderId: input.folderId },
                db
            );
            return toDetailDto(row);
        });
    }

    /**
     * Moves the song, its lyrics versions and its audio files to the trash (restorable for
     * TRASH_RETENTION_DAYS); `trashItemId` lets the client offer "Undo".
     */
    static async remove(actor: MusicActor, id: string): Promise<{ id: string; trashItemId: string }> {
        const trashItemId = await TrashServices.trash(actor.userId, "song", id);
        if (!trashItemId) return musicError(actor, "songNotFound", "NOT_FOUND");
        return { id, trashItemId };
    }

    /**
     * Sets the cover to an image uploaded for SONG_COVER (checked with storage first), or
     * removes it with null. The previous cover is released for the media clean-up.
     */
    static async setCover(actor: MusicActor, input: ZodValidationSetSongCover): Promise<SongDetailDto> {
        const song = await Repo.findById(actor.userId, input.id);
        if (!song) return musicError(actor, "songNotFound", "NOT_FOUND");
        if ((song.coverAsset?.id ?? null) === input.assetId) return toDetailDto(song);

        // Network call to storage: done before the transaction, so no row stays locked meanwhile.
        const ready = input.assetId
            ? await MediaServices.verifyUpload(actor, input.assetId, "SONG_COVER", { songId: song.id })
            : null;

        return Repo.transaction(async (db) => {
            const current = await Repo.findById(actor.userId, input.id, db);
            if (!current) return musicError(actor, "songNotFound", "NOT_FOUND");
            if (input.assetId) await MediaServices.markReady(input.assetId, ready, db);
            if (current.coverAsset && current.coverAsset.id !== input.assetId) {
                await MediaServices.release([current.coverAsset.id], db);
            }
            return toDetailDto(await Repo.setCover(current.id, input.assetId, db));
        });
    }

    /** Gives one of the caller's songs a heart, or takes it away. */
    static async setFavorite(actor: MusicActor, input: ZodValidationSetSongFavorite): Promise<SongDetailDto> {
        const song = await Repo.findById(actor.userId, input.id);
        if (!song) return musicError(actor, "songNotFound", "NOT_FOUND");
        if (song.isFavorite === input.isFavorite) return toDetailDto(song);
        return toDetailDto(await Repo.setFavorite(song, input.isFavorite));
    }

    /** Saves every song of an import, or none of them when one fails. */
    static importMany(actor: MusicActor, input: ZodValidationImportSongs): Promise<SongImportDto> {
        return Repo.transaction(async (db) => {
            const items: SongImportDto["items"] = [];
            for (const song of input.songs) {
                const row = await Repo.create(actor.userId, toWriteData(song), db);
                items.push({ id: row.id, title: row.title });
            }
            return { count: items.length, items };
        }, IMPORT_TIMEOUT_MS);
    }
}
