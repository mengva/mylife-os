import z from "zod";
import type { Locale } from "../../../apps/mylife-os-server/src/server/trpc/trpc.context";
import { getValidationLabel, getValidationMessage } from "../locales/schema/local.schema.uuid";

const buildUuidValidation = (locale: Locale) => {
    const zodValidationUuid = z
        .string()
        .trim()
        .min(
            1,
            getValidationMessage(locale, "required", {
                label: getValidationLabel(locale, "uuid"),
            })
        )
        .uuid(getValidationMessage(locale, "invalidUuid"));

    return {
        zodValidationUuid,
    };
};

export type UuidValidation = ReturnType<typeof buildUuidValidation>;

const uuidValidationCache = new Map<Locale, UuidValidation>();

/** Returns the UUID schema for a locale. Built once per locale, then cached. */
export const getUuidValidation = (locale?: Locale): UuidValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = uuidValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildUuidValidation(resolved);
        uuidValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible export (English)
// ==========================================
export const zodValidationUuid = getUuidValidation("en" as Locale).zodValidationUuid;