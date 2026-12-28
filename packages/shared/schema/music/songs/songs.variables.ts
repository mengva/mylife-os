import { z } from "zod";
import {
    getSongsValidationLabel,
    getSongsValidationMessage,
    type SongsValidationLabelKey,
    type SongsValidationMessageKey,
} from "../../../locale/music";
import type { Locale } from "../../../locale/common/common.locale.type";
import { zodSanitizeInput } from "../../common/common.variables";
import {
    SONG_LYRICS_MAX_LENGTH,
    SONG_SEARCH_MAX_LENGTH,
    SONG_STYLE_MAX_LENGTH,
    SONG_STYLES_MAX,
    SONG_TITLE_MAX_LENGTH,
    SONGS_DEFAULT_PAGE_SIZE,
    SONGS_MAX_PAGE_SIZE,
} from "./songs.constants";

// ==========================================
// Build songwriting field schemas for a locale
// ==========================================

const buildSongsValidation = (locale: Locale) => {
    const msg = (key: SongsValidationMessageKey, params?: Record<string, string | number>) =>
        getSongsValidationMessage(locale, key, params);
    const lbl = (key: SongsValidationLabelKey) => getSongsValidationLabel(locale, key);

    const text = (key: SongsValidationLabelKey, max: number, required: boolean) => {
        const label = lbl(key);
        const base = z.string({ required_error: msg("required", { label }), invalid_type_error: msg("required", { label }) })
            .trim()
            .max(max, msg("tooLong", { label, max }));
        return zodSanitizeInput(label, locale)(required ? base.min(1, msg("required", { label })) : base);
    };

    const integerInRange = (label: string, min: number, max: number) =>
        z.number({ invalid_type_error: msg("mustBeNumber", { label }) })
            .int(msg("mustBeInteger", { label }))
            .min(min, msg("outOfRange", { label, min, max }))
            .max(max, msg("outOfRange", { label, min, max }));

    const zodValidationSongTitle = text("songTitle", SONG_TITLE_MAX_LENGTH, true);
    /** One style, free text such as "Slow pop ballad, acoustic guitar". */
    const zodValidationSongStyle = text("songStyle", SONG_STYLE_MAX_LENGTH, false);
    /**
     * The song's styles. Empty boxes are dropped and repeated styles kept once
     * (compared without case), so a form can send its boxes as they are.
     */
    const zodValidationSongStyles = z
        .array(zodValidationSongStyle)
        .max(SONG_STYLES_MAX, msg("tooManyStyles", { max: SONG_STYLES_MAX }))
        .transform((styles) => {
            const seen = new Set<string>();
            return styles.filter((style) => {
                const key = style.toLocaleLowerCase();
                if (!style || seen.has(key)) return false;
                seen.add(key);
                return true;
            });
        });
    const zodValidationSongLyrics = text("lyrics", SONG_LYRICS_MAX_LENGTH, true);
    /** An empty string means "no lyrics yet". */
    const zodValidationSongOptionalLyrics = text("lyrics", SONG_LYRICS_MAX_LENGTH, false);
    const zodValidationSongSearch = text("search", SONG_SEARCH_MAX_LENGTH, false);
    const zodValidationSongFavorite = z.boolean({
        required_error: msg("required", { label: lbl("favorite") }),
        invalid_type_error: msg("required", { label: lbl("favorite") }),
    });
    const zodValidationSongsPage = integerInRange(lbl("page"), 1, 100_000).default(1);
    const zodValidationSongsLimit = integerInRange(lbl("limit"), 1, SONGS_MAX_PAGE_SIZE).default(SONGS_DEFAULT_PAGE_SIZE);

    return {
        zodValidationSongTitle,
        zodValidationSongStyle,
        zodValidationSongStyles,
        zodValidationSongLyrics,
        zodValidationSongOptionalLyrics,
        zodValidationSongSearch,
        zodValidationSongFavorite,
        zodValidationSongsPage,
        zodValidationSongsLimit,
    };
};

export type SongsValidation = ReturnType<typeof buildSongsValidation>;

const songsValidationCache = new Map<Locale, SongsValidation>();

/** Returns the songwriting field schemas for a locale. Built once per locale, then cached. */
export const getSongsValidation = (locale?: Locale): SongsValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = songsValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildSongsValidation(resolved);
        songsValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getSongsValidation("en");

export const zodValidationSongTitle = defaultSchemas.zodValidationSongTitle;
export const zodValidationSongStyle = defaultSchemas.zodValidationSongStyle;
export const zodValidationSongStyles = defaultSchemas.zodValidationSongStyles;
export const zodValidationSongLyrics = defaultSchemas.zodValidationSongLyrics;
export const zodValidationSongFavorite = defaultSchemas.zodValidationSongFavorite;
