import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getFoldersValidation } from "./folders.variables";

export const getMusicFoldersValidation = (locale?: Locale) => {
    const { zodValidationSongFolderName } = getFoldersValidation(locale);
    const { zodValidationSongFolderId } = getUuidValidation(locale);

    return {
        zodValidationSongFolderById: z.object({
            id: zodValidationSongFolderId,
        }),
        zodValidationCreateSongFolder: z.object({
            name: zodValidationSongFolderName,
        }),
        /** Gives a folder another name. */
        zodValidationUpdateSongFolder: z.object({
            id: zodValidationSongFolderId,
            name: zodValidationSongFolderName,
        }),
    };
};

const defaults = getMusicFoldersValidation("en");

export const zodValidationSongFolderById = defaults.zodValidationSongFolderById;
export const zodValidationCreateSongFolder = defaults.zodValidationCreateSongFolder;
export const zodValidationUpdateSongFolder = defaults.zodValidationUpdateSongFolder;

export type ZodValidationSongFolderById = z.infer<typeof zodValidationSongFolderById>;
export type ZodValidationCreateSongFolder = z.infer<typeof zodValidationCreateSongFolder>;
export type ZodValidationUpdateSongFolder = z.infer<typeof zodValidationUpdateSongFolder>;
