import {
    HISTORY_RANGE_DAYS,
    type HistoryRange,
    type ZodValidationHistorySummary,
    type ZodValidationListHistory,
} from "@workspace/shared/schema/music";
import { MediaStorage } from "@/server/modules/media/media.storage";
import { musicError, type MusicActor } from "../music.utils";
import { COVER_THUMBNAIL_SIZE } from "../songs/songs.services";
import { MusicHistoryRepository as Repo, type HistoryFilter, type HistoryRow } from "./history.repository";
import type { HistoryEntryDto, HistoryListDto, HistorySummaryDto } from "./history.type";

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

/**
 * The moment a period starts: midnight in the user's timezone, so "today" is their
 * calendar day and not the server's. `timezoneOffset` has the sign of
 * `Date.getTimezoneOffset()` (Laos = -420).
 */
export const rangeStart = (range: HistoryRange, timezoneOffset: number, now = new Date()): Date | null => {
    const days = HISTORY_RANGE_DAYS[range];
    if (days === null) return null;
    const offsetMs = timezoneOffset * MINUTE_MS;
    const localMidnight = Math.floor((now.getTime() - offsetMs) / DAY_MS) * DAY_MS;
    return new Date(localMidnight - (days - 1) * DAY_MS + offsetMs);
};

const toFilter = (input: ZodValidationHistorySummary): HistoryFilter => ({
    from: rangeStart(input.range, input.timezoneOffset),
    status: input.status,
    search: input.search,
});

/**
 * Length of the song at the time of the listen. A listen keeps no length of its own, but its
 * completion rate is the position as a share of it.
 */
export const trackLength = (row: Pick<HistoryRow, "status" | "lastPosition" | "completionRate">): number | null => {
    if (row.lastPosition <= 0 || row.completionRate <= 0) return null;
    if (row.status === "COMPLETED") return row.lastPosition;
    return Math.round((row.lastPosition * 100) / row.completionRate);
};

const toEntryDto = (row: HistoryRow): HistoryEntryDto => ({
    id: row.id,
    status: row.status,
    startedAt: row.startedAt.toISOString(),
    lastPosition: row.lastPosition,
    trackSeconds: trackLength(row),
    listenedSeconds: row.duration,
    completionRate: Math.round(row.completionRate),
    source: row.source,
    song: {
        id: row.song.id,
        title: row.song.title,
        coverUrl: row.song.coverAsset
            ? MediaStorage.imageUrl(row.song.coverAsset.storageKey, COVER_THUMBNAIL_SIZE)
            : null,
    },
});

export class MusicHistoryServices {
    static async list(actor: MusicActor, input: ZodValidationListHistory): Promise<HistoryListDto> {
        const [rows, total] = await Repo.findEntries(
            actor.userId,
            toFilter(input),
            (input.page - 1) * input.limit,
            input.limit
        );
        return { items: rows.map(toEntryDto), total, page: input.page, limit: input.limit };
    }

    static async summary(actor: MusicActor, input: ZodValidationHistorySummary): Promise<HistorySummaryDto> {
        const groups = await Repo.groupBySongAndStatus(actor.userId, toFilter(input));

        let totalListens = 0;
        let totalListenedSeconds = 0;
        let completed = 0;
        for (const group of groups) {
            totalListens += group._count._all;
            totalListenedSeconds += group._sum.duration ?? 0;
            if (group.status === "COMPLETED") completed += group._count._all;
        }

        return {
            totalListens,
            totalListenedSeconds,
            distinctSongs: new Set(groups.map((group) => group.songId)).size,
            completedPercent: totalListens > 0 ? Math.round((completed / totalListens) * 100) : 0,
        };
    }

    static async remove(actor: MusicActor, id: string): Promise<{ id: string }> {
        const { count } = await Repo.deleteEntry(actor.userId, id);
        if (count === 0) return musicError(actor, "historyNotFound", "NOT_FOUND");
        return { id };
    }

    /** Deletes every listen of the caller, whatever filter the page shows. */
    static async clear(actor: MusicActor): Promise<{ count: number }> {
        const { count } = await Repo.deleteAll(actor.userId);
        return { count };
    }
}
