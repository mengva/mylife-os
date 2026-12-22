import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getBackupFieldValidation } from "./backup.variables";

export const getSettingsBackupValidation = (locale?: Locale) => {
    const v = getBackupFieldValidation(locale);

    return {
        zodValidationExportBackup: z.object({
            sections: z
                .array(v.zodValidationBackupSection)
                .min(1, v.selectAtLeastOneMessage)
                .transform((sections) => Array.from(new Set(sections))),
        }),
    };
};

const defaults = getSettingsBackupValidation("en");

export const zodValidationExportBackup = defaults.zodValidationExportBackup;

export type ZodValidationExportBackupInput = z.input<typeof zodValidationExportBackup>;
export type ZodValidationExportBackup = z.output<typeof zodValidationExportBackup>;
