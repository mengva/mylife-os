import type { ListeningStatusValue } from "../library/library.type";

/** The song of a listen, with a small cover when it has one. */
export interface HistorySongDto {
    id: string;
    title: string;
    coverUrl: string | null;
}

/** One listen, as returned by the API. */
export interface HistoryEntryDto {
    id: string;
    status: ListeningStatusValue;
    /** ISO timestamp */
    startedAt: string;
    /** Where in the song the listen ended, in seconds. */
    lastPosition: number;
    /** Length of the song, in seconds; null when it is not known. */
    trackSeconds: number | null;
    /** Seconds really listened to: jumping ahead does not count. */
    listenedSeconds: number;
    /** 0–100 */
    completionRate: number;
    source: string | null;
    song: HistorySongDto;
}

export interface HistoryListDto {
    items: HistoryEntryDto[];
    total: number;
    page: number;
    limit: number;
}

export interface HistorySummaryDto {
    totalListens: number;
    totalListenedSeconds: number;
    /** Different songs listened to. */
    distinctSongs: number;
    /** Share of the listens that reached the end, 0–100. */
    completedPercent: number;
}
