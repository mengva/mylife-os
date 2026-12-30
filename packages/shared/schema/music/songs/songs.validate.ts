import { z } from "zod";
import { getSongsValidationMessage } from "../../../locale/music";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation, zodLimitedList } from "../../common/common.variables";
import { SONG_IMPORT_MAX_SONGS } from "./songs.constants";
import { getSongsValidation } from "./songs.variables";

export const getMusicSongsValidation = (locale?: Locale) => {
    const {
        zodValidationSongTitle,
        zodValidationSongStyles,
        zodValidationSongLyrics,
        zodValidationSongOptionalLyrics,
        zodValidationSongSearch,
        zodValidationSongFavorite,
        zodValidationSongsPage,
        zodValidationSongsLimit,
    } = getSongsValidation(locale);
    const { zodValidationSongId, zodValidationSongFolderId, zodValidationMediaAssetId } = getUuidValidation(locale);
    const msg = (key: Parameters<typeof getSongsValidationMessage>[1], params?: Record<string, string | number>) =>
        getSongsValidationMessage(locale, key, params);

    /** The three fields a user writes: name, styles and lyrics. */
    const zodValidationSongFields = z.object({
        title: zodValidationSongTitle,
        styles: zodValidationSongStyles.default([]),
        lyrics: zodValidationSongLyrics,
    });
    /** The folder of a song; null = in no folder. */
    const folderId = zodValidationSongFolderId.nullable().optional();
    const zodValidationCreateSong = zodValidationSongFields.extend({ folderId });

    return {
        zodValidationListSongs: z.object({
            search: zodValidationSongSearch.optional(),
            /** true = only the songs with a heart. */
            favoritesOnly: zodValidationSongFavorite.optional(),
            /** Only the songs in this folder. */
            folderId: zodValidationSongFolderId.optional(),
            page: zodValidationSongsPage,
            limit: zodValidationSongsLimit,
        }),
        zodValidationSongById: z.object({
            id: zodValidationSongId,
        }),
        zodValidationCreateSong,
        /** The editor of a song made from an audio file: it has no lyrics, and may stay that way. */
        zodValidationSongWithoutLyricsForm: zodValidationCreateSong.extend({ lyrics: zodValidationSongOptionalLyrics }),
        /** New lyrics are saved as a new version; the earlier versions are kept. */
        zodValidationUpdateSong: z
            .object({
                id: zodValidationSongId,
                title: zodValidationSongTitle.optional(),
                styles: zodValidationSongStyles.optional(),
                lyrics: zodValidationSongLyrics.optional(),
                folderId,
            })
            .strict()
            .refine(
                (v) => v.title !== undefined || v.styles !== undefined || v.lyrics !== undefined || v.folderId !== undefined,
                { message: msg("nothingToUpdate") }
            ),
        /** Sets the cover to an uploaded image (purpose SONG_COVER), or removes it with null. */
        zodValidationSetSongCover: z.object({
            id: zodValidationSongId,
            assetId: zodValidationMediaAssetId.nullable(),
        }),
        /** Gives the song a heart, or takes it away. */
        zodValidationSetSongFavorite: z.object({
            id: zodValidationSongId,
            isFavorite: zodValidationSongFavorite,
        }),
        /** Songs read from a Word or Excel file, saved together. */
        zodValidationImportSongs: z.object({
            songs: zodLimitedList(
                z.array(zodValidationSongFields).min(1, msg("importEmpty")),
                SONG_IMPORT_MAX_SONGS,
                msg("importTooMany", { max: SONG_IMPORT_MAX_SONGS })
            ),
        }),
    };
};

const defaults = getMusicSongsValidation("en");

export const zodValidationListSongs = defaults.zodValidationListSongs;
export const zodValidationSongById = defaults.zodValidationSongById;
export const zodValidationCreateSong = defaults.zodValidationCreateSong;
export const zodValidationUpdateSong = defaults.zodValidationUpdateSong;
export const zodValidationImportSongs = defaults.zodValidationImportSongs;
export const zodValidationSetSongCover = defaults.zodValidationSetSongCover;
export const zodValidationSetSongFavorite = defaults.zodValidationSetSongFavorite;

export type ZodValidationListSongsInput = z.input<typeof zodValidationListSongs>;
export type ZodValidationListSongs = z.output<typeof zodValidationListSongs>;
export type ZodValidationSongById = z.infer<typeof zodValidationSongById>;
/** What a form sends (styles may hold empty boxes). */
export type ZodValidationCreateSongInput = z.input<typeof zodValidationCreateSong>;
/** What the server works with (styles cleaned up). */
export type ZodValidationCreateSong = z.output<typeof zodValidationCreateSong>;
export type ZodValidationUpdateSongInput = z.input<typeof zodValidationUpdateSong>;
export type ZodValidationUpdateSong = z.output<typeof zodValidationUpdateSong>;
export type ZodValidationSetSongCover = z.infer<typeof zodValidationSetSongCover>;
export type ZodValidationSetSongFavorite = z.infer<typeof zodValidationSetSongFavorite>;
export type ZodValidationImportSongsInput = z.input<typeof zodValidationImportSongs>;
export type ZodValidationImportSongs = z.output<typeof zodValidationImportSongs>;
