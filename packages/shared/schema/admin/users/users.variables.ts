import { z } from "zod";
import {
    getAdminUsersValidationLabel,
    getAdminUsersValidationMessage,
    type AdminUsersValidationLabelKey,
    type AdminUsersValidationMessageKey,
} from "../../../locale/admin";
import type { Locale } from "../../../locale/common/common.locale.type";
import { USER_ROLES } from "../../auth/auth.constants";
import { zodSanitizeInput } from "../../common/common.variables";
import { ADMIN_USER_STATUSES, ADMIN_USERS_SEARCH_MAX_LENGTH, ASSIGNABLE_USER_ROLES } from "./users.constants";

// ==========================================
// Build admin-users field schemas for a locale
// ==========================================

const buildAdminUsersValidation = (locale: Locale) => {
    const msg = (key: AdminUsersValidationMessageKey, params?: Record<string, string | number>) =>
        getAdminUsersValidationMessage(locale, key, params);
    const lbl = (key: AdminUsersValidationLabelKey) => getAdminUsersValidationLabel(locale, key);

    const enumOf = <T extends readonly [string, ...string[]]>(values: T, label: string) =>
        z.enum(values as unknown as [T[number], ...T[number][]], {
            errorMap: () => ({ message: msg("invalidOption", { label }) }),
        });

    return {
        zodValidationAdminUsersSearch: zodSanitizeInput(lbl("search"), locale)(
            z.string().trim().max(ADMIN_USERS_SEARCH_MAX_LENGTH, msg("tooLong", { label: lbl("search") }))
        ),
        zodValidationAdminUsersRoleFilter: enumOf(USER_ROLES, lbl("role")),
        zodValidationAdminUsersStatus: enumOf(ADMIN_USER_STATUSES, lbl("status")),
        zodValidationAssignableUserRole: enumOf(ASSIGNABLE_USER_ROLES, lbl("role")),
        zodValidationAdminUserIsActive: z.boolean({
            errorMap: () => ({ message: msg("invalidOption", { label: lbl("status") }) }),
        }),
    };
};

export type AdminUsersFieldValidation = ReturnType<typeof buildAdminUsersValidation>;

const adminUsersValidationCache = new Map<Locale, AdminUsersFieldValidation>();

/** Returns the admin-users field schemas for a locale. Built once per locale, then cached. */
export const getAdminUsersFieldValidation = (locale?: Locale): AdminUsersFieldValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = adminUsersValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildAdminUsersValidation(resolved);
        adminUsersValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// Backward-compatible exports (English)
const defaultSchemas = getAdminUsersFieldValidation("en");

export const zodValidationAssignableUserRole = defaultSchemas.zodValidationAssignableUserRole;
