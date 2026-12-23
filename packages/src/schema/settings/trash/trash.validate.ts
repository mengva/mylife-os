import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getFileValidation } from "../../common/common.validate";
import { getTrashFieldValidation } from "./trash.variables";

export const getSettingsTrashValidation = (locale?: Locale) => {
    const v = getTrashFieldValidation(locale);
    const { zodValidationFilter } = getFileValidation(locale);
    const { zodValidationTrashItemId } = getUuidValidation(locale);

    return {
        /** One page of the trash, newest first; optionally one kind only. */
        zodValidationListTrash: zodValidationFilter.extend({
            entity: v.zodValidationTrashEntity.optional(),
        }),
        /** Restore or delete forever. */
        zodValidationTrashItemById: z.object({ id: zodValidationTrashItemId }),
    };
};

const defaults = getSettingsTrashValidation("en");

export const zodValidationListTrash = defaults.zodValidationListTrash;
export const zodValidationTrashItemById = defaults.zodValidationTrashItemById;

export type ZodValidationListTrashInput = z.input<typeof zodValidationListTrash>;
export type ZodValidationListTrash = z.output<typeof zodValidationListTrash>;
export type ZodValidationTrashItemById = z.output<typeof zodValidationTrashItemById>;
