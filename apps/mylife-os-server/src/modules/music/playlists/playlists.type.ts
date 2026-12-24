import type { AudioKind } from "@workspace/shared/schema/music";

/** A song as shown on a playlist cover or row. */
export interface PlaylistSongDto {
    id: string;
    title: string;
    coverUrl: string | null;
}

export interface PlaylistSummaryDto {
    id: string;
    name: string;
    description: string | null;
    trackCount: number;
    /** Files of unknown length count as 0. */
    totalDurationSeconds: number;
    /** Songs of the first four tracks, for the cover. */
    coverSongs: PlaylistSongDto[];
}

/** One track of a playlist. */
export interface PlaylistTrackDto {
    audioId: string;
    kind: AudioKind;
    /** Audio title, or the file name when no title was given. */
    title: string;
    durationSeconds: number | null;
    song: PlaylistSongDto;
}

export interface PlaylistDetailDto extends PlaylistSummaryDto {
    /** In play order. */
    tracks: PlaylistTrackDto[];
}
