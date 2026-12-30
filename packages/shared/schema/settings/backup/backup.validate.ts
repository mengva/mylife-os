import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { zodLimitedList } from "../../common/common.variables";
import { BACKUP_SECTIONS } from "./backup.constants";
import { getBackupFieldValidation } from "./backup.variables";

export const getSettingsBackupValidation = (locale?: Locale) => {
    const v = getBackupFieldValidation(locale);

    return {
        zodValidationExportBackup: z.object({
            // There are no more sections than these, so a longer list is wrong.
            sections: zodLimitedList(
                z.array(v.zodValidationBackupSection).min(1, v.selectAtLeastOneMessage),
                BACKUP_SECTIONS.length,
                v.invalidSectionMessage
            ).transform((sections) => Array.from(new Set(sections))),
        }),
    };
};

const defaults = getSettingsBackupValidation("en");

export const zodValidationExportBackup = defaults.zodValidationExportBackup;

export type ZodValidationExportBackupInput = z.input<typeof zodValidationExportBackup>;
export type ZodValidationExportBackup = z.output<typeof zodValidationExportBackup>;
