import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getSongsValidation } from "../songs/songs.variables";
import { getVersionsValidation } from "./versions.variables";

export const getMusicVersionsValidation = (locale?: Locale) => {
    const { zodValidationVersionNote } = getVersionsValidation(locale);
    const { zodValidationSongLyrics } = getSongsValidation(locale);
    const { zodValidationSongId } = getUuidValidation(locale);

    return {
        zodValidationListSongVersions: z.object({
            songId: zodValidationSongId,
        }),
        /** The server gives the version its number. */
        zodValidationCreateSongVersion: z.object({
            songId: zodValidationSongId,
            lyrics: zodValidationSongLyrics,
            note: zodValidationVersionNote.optional(),
        }),
    };
};

const defaults = getMusicVersionsValidation("en");

export const zodValidationListSongVersions = defaults.zodValidationListSongVersions;
export const zodValidationCreateSongVersion = defaults.zodValidationCreateSongVersion;

export type ZodValidationListSongVersions = z.infer<typeof zodValidationListSongVersions>;
export type ZodValidationCreateSongVersion = z.infer<typeof zodValidationCreateSongVersion>;
