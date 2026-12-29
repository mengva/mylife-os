import type { AudioKind } from "@workspace/shared/schema/music";

/** Song summary attached to library rows. */
export interface LibrarySongDto {
    id: string;
    title: string;
    genre: string | null;
}

/** One audio file in the music library, as returned by the API. */
export interface LibraryAudioDto {
    id: string;
    kind: AudioKind;
    /** Audio title, or the name of the song when no title was given. */
    title: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    durationSeconds: number | null;
    isPrimary: boolean;
    versionNumber: number | null;
    /** ISO timestamp */
    createdAt: string;
    /** URL the browser can play directly. */
    streamUrl: string;
    /** Link to save the original file. Works for its owner only, for one to two hours. */
    downloadUrl: string;
    song: LibrarySongDto;
}

export interface LibraryAudioListDto {
    items: LibraryAudioDto[];
    total: number;
    page: number;
    limit: number;
}

export interface LibraryStatsDto {
    totalAudios: number;
    songsWithAudio: number;
    totalDurationSeconds: number;
    totalListens: number;
    /** Number of audio files per type (every type is present, 0 when empty). */
    kindCounts: Record<AudioKind, number>;
}

export type ListeningStatusValue = "PLAYING" | "PAUSED" | "COMPLETED" | "SKIPPED" | "STOPPED";

export interface ListeningHistoryDto {
    id: string;
    status: ListeningStatusValue;
    /** ISO timestamp */
    startedAt: string;
    lastPosition: number;
    listenedSeconds: number;
    /** 0–100 */
    completionRate: number;
    source: string | null;
    song: LibrarySongDto;
}

export interface ListeningHistoryListDto {
    items: ListeningHistoryDto[];
    total: number;
    page: number;
    limit: number;
}
