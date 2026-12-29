import type { PlaylistItem } from "@/server/generated/client";
import { MediaRepository } from "@/server/modules/media/media.repository";
import { settingsError } from "../settings.utils";
import { inChunks } from "./trash.handlers.shared";
import type { AudioSnapshot, DbClient, PlaylistSnapshot, SongSnapshot, TrashHandler } from "./trash.type";

// Music: songs, playlists, audio files. Stored files (covers, audio) are only released here; the
// media clean-up keeps them longer than the trash keeps items, so a restore finds them again.

/** Listening history rows written by one insert (every column of a row is one query parameter). */
const HISTORY_CHUNK = 2000;

/** Its cover, if any, and its audio files. */
const songFiles = (song: { coverAssetId: string | null }, audios: { assetId: string }[]): string[] =>
    [song.coverAssetId, ...audios.map((audio) => audio.assetId)].filter((id) => id !== null);

/**
 * Puts audio files back into the playlists they were in, if the playlist still exists. Each keeps
 * its place unless something else took it since: then it goes to the end, as positions are unique.
 */
const restorePlaylistItems = async (db: DbClient, userId: string, items: PlaylistItem[]) => {
    for (const playlistId of new Set(items.map((item) => item.playlistId))) {
        // Same lock as every other change to the tracks of a playlist.
        const { count } = await db.playlist.updateMany({ where: { id: playlistId, userId }, data: { updatedAt: new Date() } });
        if (count === 0) continue;

        const current = await db.playlistItem.findMany({ where: { playlistId }, select: { position: true } });
        const taken = new Set(current.map((item) => item.position));
        const own = items.filter((item) => item.playlistId === playlistId).sort((a, b) => a.position - b.position);
        let last = Math.max(-1, ...taken, ...own.map((item) => item.position));
        const data = own.map((item) => (taken.has(item.position) ? { ...item, position: ++last } : item));
        await db.playlistItem.createMany({ data, skipDuplicates: true });
    }
};

/** A song (`ref` = its id) with its lyrics versions, audio files, journal links and listening history. */
export const songHandler: TrashHandler<SongSnapshot> = {
    entity: "song",

    async capture(db, userId, ref) {
        const found = await db.song.findFirst({
            where: { id: ref, userId },
            include: { versions: true, audios: { include: { playlistItems: true } }, journals: true, listeningHistories: true },
        });
        if (!found) return null;
        const { versions, audios: foundAudios, journals, listeningHistories, ...song } = found;
        const playlistItems = foundAudios.flatMap((audio) => audio.playlistItems);
        const audios = foundAudios.map(({ playlistItems: _items, ...audio }) => audio);

        // Everything that belongs to the song goes by cascade.
        await db.song.delete({ where: { id: song.id } });
        await MediaRepository.markDeleted(songFiles(song, audios), db);

        return {
            entityId: song.id,
            summary: { title: song.title, genre: song.genre, versionCount: versions.length, audioCount: audios.length },
            snapshot: { song, versions, audios, playlistItems, journals, listeningHistories },
        };
    },

    async restore(db, actor, { song, versions, audios, playlistItems, journals, listeningHistories }) {
        const userId = actor.userId;
        // A file already removed from storage is left out: its row would point to nothing.
        const files = new Set(await MediaRepository.reclaim(userId, songFiles(song, audios), db));
        const coverAssetId = song.coverAssetId && files.has(song.coverAssetId) ? song.coverAssetId : null;

        // Its folder may have been deleted since; songs deleted before folders existed have none.
        const folder = song.folderId
            ? await db.songFolder.findFirst({ where: { id: song.folderId, userId }, select: { id: true } })
            : null;

        await db.song.create({ data: { ...song, userId, coverAssetId, folderId: folder?.id ?? null } });
        if (versions.length > 0) await db.songVersion.createMany({ data: versions });

        const liveAudios = audios.filter((audio) => files.has(audio.assetId)).map((audio) => ({ ...audio, userId }));
        if (liveAudios.length > 0) await db.songAudio.createMany({ data: liveAudios });
        const audioIds = new Set(liveAudios.map((audio) => audio.id));
        await restorePlaylistItems(db, userId, playlistItems.filter((item) => audioIds.has(item.audioId)));

        // Journal entries deleted since are left out.
        if (journals.length > 0) {
            const existing = await db.dailyJournal.findMany({
                where: { id: { in: journals.map((link) => link.journalId) }, userId },
                select: { id: true },
            });
            const kept = new Set(existing.map((journal) => journal.id));
            const links = journals.filter((link) => kept.has(link.journalId));
            if (links.length > 0) await db.journalSong.createMany({ data: links, skipDuplicates: true });
        }
        for (const chunk of inChunks(listeningHistories, HISTORY_CHUNK)) {
            await db.listeningHistory.createMany({ data: chunk.map((entry) => ({ ...entry, userId })) });
        }
    },

    files: ({ song, audios }) => songFiles(song, audios),
};

/** A playlist (`ref` = its id) with the order of its tracks. The audio files themselves stay. */
export const playlistHandler: TrashHandler<PlaylistSnapshot> = {
    entity: "playlist",

    async capture(db, userId, ref) {
        const found = await db.playlist.findFirst({ where: { id: ref, userId }, include: { items: true } });
        if (!found) return null;
        const { items, ...playlist } = found;

        await db.playlist.delete({ where: { id: playlist.id } });

        return {
            entityId: playlist.id,
            summary: { name: playlist.name, trackCount: items.length },
            snapshot: { playlist, items },
        };
    },

    async restore(db, actor, { playlist, items }) {
        const userId = actor.userId;
        // Same rule as creating a playlist: one name, whatever the letter case.
        const taken = await db.playlist.findFirst({
            where: { userId, name: { equals: playlist.name, mode: "insensitive" } },
            select: { id: true },
        });
        if (taken) settingsError(actor, "trashRestorePlaylistExists", "CONFLICT");

        await db.playlist.create({ data: { ...playlist, userId } });

        // Audio files deleted since are left out.
        if (items.length > 0) {
            const existing = await db.songAudio.findMany({
                where: { id: { in: items.map((item) => item.audioId) }, userId },
                select: { id: true },
            });
            const kept = new Set(existing.map((audio) => audio.id));
            const tracks = items.filter((item) => kept.has(item.audioId));
            if (tracks.length > 0) await db.playlistItem.createMany({ data: tracks });
        }
    },
};

/** An uploaded audio file of a song (`ref` = its id), with its places in playlists. */
export const audioHandler: TrashHandler<AudioSnapshot> = {
    entity: "audio",

    async capture(db, userId, ref) {
        const found = await db.songAudio.findFirst({
            where: { id: ref, userId },
            include: {
                playlistItems: true,
                song: { select: { title: true } },
                asset: { select: { fileName: true, durationSeconds: true } },
            },
        });
        if (!found) return null;
        const { playlistItems, song, asset, ...audio } = found;

        // Its places in playlists go by cascade; the listening history belongs to the song and stays.
        await db.songAudio.delete({ where: { id: audio.id } });
        await MediaRepository.markDeleted([audio.assetId], db);

        return {
            entityId: audio.id,
            summary: { title: audio.title?.trim() || asset.fileName, songTitle: song.title, durationSeconds: asset.durationSeconds },
            snapshot: { audio, playlistItems },
        };
    },

    async restore(db, actor, { audio, playlistItems }) {
        const userId = actor.userId;
        const song = await db.song.findFirst({ where: { id: audio.songId, userId }, select: { id: true } });
        if (!song) settingsError(actor, "trashRestoreAudioSongMissing", "CONFLICT");
        const [file] = await MediaRepository.reclaim(userId, [audio.assetId], db);
        if (!file) settingsError(actor, "trashRestoreAudioFileMissing", "CONFLICT");

        const version = audio.versionId
            ? await db.songVersion.findFirst({ where: { id: audio.versionId, songId: audio.songId }, select: { id: true } })
            : null;
        // A song has at most one main audio: one chosen since stays.
        const main = audio.isPrimary
            ? await db.songAudio.findFirst({ where: { songId: audio.songId, isPrimary: true }, select: { id: true } })
            : null;
        await db.songAudio.create({
            data: { ...audio, userId, versionId: version?.id ?? null, isPrimary: audio.isPrimary && !main },
        });
        await restorePlaylistItems(db, userId, playlistItems);
    },

    files: ({ audio }) => [audio.assetId],
};
