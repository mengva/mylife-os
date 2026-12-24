import { z } from "zod";
import {
    getPlaylistsValidationLabel,
    getPlaylistsValidationMessage,
    type PlaylistsValidationLabelKey,
    type PlaylistsValidationMessageKey,
} from "../../../locale/music";
import type { Locale } from "../../../locale/common/common.locale.type";
import { zodSanitizeInput } from "../../common/common.variables";
import {
    PLAYLIST_DESCRIPTION_MAX_LENGTH,
    PLAYLIST_MOVE_DIRECTIONS,
    PLAYLIST_NAME_MAX_LENGTH,
} from "./playlists.constants";

// ==========================================
// Build playlist field schemas for a locale
// ==========================================

const buildPlaylistsValidation = (locale: Locale) => {
    const msg = (key: PlaylistsValidationMessageKey, params?: Record<string, string | number>) =>
        getPlaylistsValidationMessage(locale, key, params);
    const lbl = (key: PlaylistsValidationLabelKey) => getPlaylistsValidationLabel(locale, key);

    const zodValidationPlaylistName = zodSanitizeInput(lbl("playlistName"), locale)(
        z.string({ required_error: msg("required", { label: lbl("playlistName") }) })
            .trim()
            .min(1, msg("required", { label: lbl("playlistName") }))
            .max(PLAYLIST_NAME_MAX_LENGTH, msg("tooLong", { label: lbl("playlistName"), max: PLAYLIST_NAME_MAX_LENGTH }))
    );
    const zodValidationPlaylistDescription = zodSanitizeInput(lbl("playlistDescription"), locale)(
        z.string()
            .trim()
            .max(
                PLAYLIST_DESCRIPTION_MAX_LENGTH,
                msg("tooLong", { label: lbl("playlistDescription"), max: PLAYLIST_DESCRIPTION_MAX_LENGTH })
            )
    );
    const zodValidationPlaylistMoveDirection = z.enum(PLAYLIST_MOVE_DIRECTIONS, {
        errorMap: () => ({ message: msg("invalidOption", { label: lbl("moveDirection") }) }),
    });

    return { zodValidationPlaylistName, zodValidationPlaylistDescription, zodValidationPlaylistMoveDirection };
};

export type PlaylistsValidation = ReturnType<typeof buildPlaylistsValidation>;

const playlistsValidationCache = new Map<Locale, PlaylistsValidation>();

/** Returns the playlist field schemas for a locale. Built once per locale, then cached. */
export const getPlaylistsValidation = (locale?: Locale): PlaylistsValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = playlistsValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildPlaylistsValidation(resolved);
        playlistsValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getPlaylistsValidation("en");

export const zodValidationPlaylistName = defaultSchemas.zodValidationPlaylistName;
export const zodValidationPlaylistDescription = defaultSchemas.zodValidationPlaylistDescription;
export const zodValidationPlaylistMoveDirection = defaultSchemas.zodValidationPlaylistMoveDirection;
