import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getLibraryValidation } from "./library.variables";

export const getMusicLibraryValidation = (locale?: Locale) => {
    const {
        zodValidationLibrarySearch,
        zodValidationAudioKind,
        zodValidationLibrarySort,
        zodValidationLibraryPage,
        zodValidationLibraryLimit,
        zodValidationListeningHistoryLimit,
        zodValidationListeningSource,
        zodValidationListenEndStatus,
        zodValidationListenPosition,
        zodValidationListenedSeconds,
    } = getLibraryValidation(locale);
    const { zodValidationSongAudioId, zodValidationSongFolderId, zodValidationSongId, zodValidationListeningHistoryId } =
        getUuidValidation(locale);

    return {
        zodValidationListLibrary: z.object({
            kind: zodValidationAudioKind.optional(),
            search: zodValidationLibrarySearch.optional(),
            /** Only the audio files of this song. */
            songId: zodValidationSongId.optional(),
            /** Only the audio files of the songs in this folder. */
            folderId: zodValidationSongFolderId.optional(),
            sort: zodValidationLibrarySort.default("newest"),
            page: zodValidationLibraryPage,
            limit: zodValidationLibraryLimit,
        }),
        zodValidationListListeningHistory: z.object({
            page: zodValidationLibraryPage,
            limit: zodValidationListeningHistoryLimit,
        }),
        zodValidationRecordListen: z.object({
            /**
             * Made by the player, one per listen. Sent again with a higher `listenedSeconds` it
             * continues that listen, so it can be saved while the song is still playing.
             */
            listenId: zodValidationListeningHistoryId.optional(),
            audioId: zodValidationSongAudioId,
            source: zodValidationListeningSource.default("LIBRARY"),
            status: zodValidationListenEndStatus,
            /** Last playback position, in seconds. */
            lastPosition: zodValidationListenPosition,
            /** Seconds actually listened (can differ from the position after seeking). */
            listenedSeconds: zodValidationListenedSeconds,
        }),
    };
};

const defaults = getMusicLibraryValidation("en");

export const zodValidationListLibrary = defaults.zodValidationListLibrary;
export const zodValidationListListeningHistory = defaults.zodValidationListListeningHistory;
export const zodValidationRecordListen = defaults.zodValidationRecordListen;

export type ZodValidationListLibraryInput = z.input<typeof zodValidationListLibrary>;
export type ZodValidationListLibrary = z.output<typeof zodValidationListLibrary>;
export type ZodValidationListListeningHistoryInput = z.input<typeof zodValidationListListeningHistory>;
export type ZodValidationListListeningHistory = z.output<typeof zodValidationListListeningHistory>;
export type ZodValidationRecordListenInput = z.input<typeof zodValidationRecordListen>;
export type ZodValidationRecordListen = z.output<typeof zodValidationRecordListen>;
