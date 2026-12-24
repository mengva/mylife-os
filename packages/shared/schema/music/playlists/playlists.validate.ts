import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getPlaylistsValidation } from "./playlists.variables";

export const getMusicPlaylistsValidation = (locale?: Locale) => {
    const { zodValidationPlaylistName, zodValidationPlaylistDescription, zodValidationPlaylistMoveDirection } =
        getPlaylistsValidation(locale);
    const { zodValidationPlaylistId, zodValidationSongAudioId } = getUuidValidation(locale);

    /** One audio file in one playlist. */
    const zodValidationPlaylistAudio = z.object({
        playlistId: zodValidationPlaylistId,
        audioId: zodValidationSongAudioId,
    });

    return {
        zodValidationPlaylistById: z.object({
            id: zodValidationPlaylistId,
        }),
        /** An empty description means "no description". */
        zodValidationCreatePlaylist: z.object({
            name: zodValidationPlaylistName,
            description: zodValidationPlaylistDescription.optional(),
        }),
        zodValidationPlaylistAudio,
        /** Moves an audio one place up or down. */
        zodValidationMovePlaylistAudio: zodValidationPlaylistAudio.extend({
            direction: zodValidationPlaylistMoveDirection,
        }),
    };
};

const defaults = getMusicPlaylistsValidation("en");

export const zodValidationPlaylistById = defaults.zodValidationPlaylistById;
export const zodValidationCreatePlaylist = defaults.zodValidationCreatePlaylist;
export const zodValidationPlaylistAudio = defaults.zodValidationPlaylistAudio;
export const zodValidationMovePlaylistAudio = defaults.zodValidationMovePlaylistAudio;

export type ZodValidationPlaylistById = z.infer<typeof zodValidationPlaylistById>;
export type ZodValidationCreatePlaylist = z.infer<typeof zodValidationCreatePlaylist>;
export type ZodValidationPlaylistAudio = z.infer<typeof zodValidationPlaylistAudio>;
export type ZodValidationMovePlaylistAudio = z.infer<typeof zodValidationMovePlaylistAudio>;
