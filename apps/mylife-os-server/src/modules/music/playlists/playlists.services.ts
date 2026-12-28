import type { Prisma } from "@/server/generated/client";
import {
    PLAYLIST_MAX_AUDIOS,
    type ZodValidationCreatePlaylist,
    type ZodValidationMovePlaylistAudio,
    type ZodValidationPlaylistAudio,
} from "@workspace/shared/schema/music";
import { TrashServices } from "@/server/modules/settings/trash/trash.services";
import { isUniqueViolation, musicError, toAudioStreamUrl, toTrackTitle, type MusicActor } from "../music.utils";
import { toCoverThumbnailUrl } from "../songs/songs.services";
import { MusicPlaylistsRepository as Repo, type PlaylistRow } from "./playlists.repository";
import type { PlaylistDetailDto, PlaylistSongDto, PlaylistSummaryDto } from "./playlists.type";

/** The cover is a 2×2 grid. */
const COVER_TRACKS = 4;

type ItemRow = PlaylistRow["items"][number];

const toSongDto = ({ audio: { song } }: ItemRow): PlaylistSongDto => ({
    id: song.id,
    title: song.title,
    coverUrl: toCoverThumbnailUrl(song.coverAsset),
});

const toSummaryDto = (row: PlaylistRow): PlaylistSummaryDto => ({
    id: row.id,
    name: row.name,
    description: row.description,
    trackCount: row.items.length,
    totalDurationSeconds: row.items.reduce((sum, item) => sum + (item.audio.asset.durationSeconds ?? 0), 0),
    coverSongs: row.items.slice(0, COVER_TRACKS).map(toSongDto),
});

const toDetailDto = (row: PlaylistRow): PlaylistDetailDto => ({
    ...toSummaryDto(row),
    tracks: row.items.map((item) => ({
        audioId: item.audioId,
        kind: item.audio.kind,
        title: toTrackTitle(item.audio),
        fileName: item.audio.asset.fileName,
        durationSeconds: item.audio.asset.durationSeconds,
        streamUrl: toAudioStreamUrl(item.audio.asset.storageKey),
        song: toSongDto(item),
    })),
});

export class MusicPlaylistsServices {
    static async list(actor: MusicActor): Promise<PlaylistSummaryDto[]> {
        return (await Repo.findAll(actor.userId)).map(toSummaryDto);
    }

    static async get(actor: MusicActor, id: string): Promise<PlaylistDetailDto> {
        const row = await Repo.findById(actor.userId, id);
        if (!row) return musicError(actor, "playlistNotFound", "NOT_FOUND");
        return toDetailDto(row);
    }

    /** Names are unique per user, whatever their upper and lower case. */
    static async create(actor: MusicActor, input: ZodValidationCreatePlaylist): Promise<{ id: string; name: string }> {
        if (await Repo.findByName(actor.userId, input.name)) return musicError(actor, "playlistExists", "CONFLICT");
        try {
            return await Repo.create({ userId: actor.userId, name: input.name, description: input.description || null });
        } catch (error) {
            if (isUniqueViolation(error)) return musicError(actor, "playlistExists", "CONFLICT");
            throw error;
        }
    }

    /** Moves the playlist to the trash (restorable for TRASH_RETENTION_DAYS); `trashItemId` lets the client offer "Undo". The audio files stay. */
    static async remove(actor: MusicActor, id: string): Promise<{ id: string; trashItemId: string }> {
        const trashItemId = await TrashServices.trash(actor.userId, "playlist", id);
        if (!trashItemId) return musicError(actor, "playlistNotFound", "NOT_FOUND");
        return { id, trashItemId };
    }

    /** Runs a change to the items of the caller's playlist, one at a time per playlist. */
    private static changeItems<T>(
        actor: MusicActor,
        playlistId: string,
        change: (db: Prisma.TransactionClient) => Promise<T>
    ): Promise<T> {
        return Repo.transaction(async (db) => {
            const { count } = await Repo.lock(actor.userId, playlistId, db);
            if (count === 0) return musicError(actor, "playlistNotFound", "NOT_FOUND");
            return change(db);
        });
    }

    /** Adds one of the caller's audio files at the end. */
    static addAudio(actor: MusicActor, { playlistId, audioId }: ZodValidationPlaylistAudio): Promise<ZodValidationPlaylistAudio> {
        return this.changeItems(actor, playlistId, async (db) => {
            if (!(await Repo.findOwnAudio(actor.userId, audioId, db))) return musicError(actor, "audioNotFound", "NOT_FOUND");
            if (await Repo.findItem(playlistId, audioId, db)) return musicError(actor, "playlistAudioExists", "CONFLICT");
            const { count, lastPosition } = await Repo.itemsInfo(playlistId, db);
            if (count >= PLAYLIST_MAX_AUDIOS) return musicError(actor, "playlistFull", "CONFLICT");
            await Repo.addItem(playlistId, audioId, lastPosition + 1, db);
            return { playlistId, audioId };
        });
    }

    static removeAudio(actor: MusicActor, { playlistId, audioId }: ZodValidationPlaylistAudio): Promise<ZodValidationPlaylistAudio> {
        return this.changeItems(actor, playlistId, async (db) => {
            const { count } = await Repo.deleteItem(playlistId, audioId, db);
            if (count === 0) return musicError(actor, "playlistAudioMissing", "NOT_FOUND");
            return { playlistId, audioId };
        });
    }

    /** Swaps the audio with the one before or after it; at the end of the list nothing changes. */
    static moveAudio(
        actor: MusicActor,
        { playlistId, audioId, direction }: ZodValidationMovePlaylistAudio
    ): Promise<ZodValidationPlaylistAudio> {
        return this.changeItems(actor, playlistId, async (db) => {
            const item = await Repo.findItem(playlistId, audioId, db);
            if (!item) return musicError(actor, "playlistAudioMissing", "NOT_FOUND");
            const neighbour = await Repo.findNeighbour(playlistId, item.position, direction, db);
            if (neighbour) {
                await Repo.setPosition(item.id, neighbour.position, db);
                await Repo.setPosition(neighbour.id, item.position, db);
            }
            return { playlistId, audioId };
        });
    }
}
