import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getValidationMessage as getAuthValidationMessage } from "../../../locale/auth/auth.locale.validate";
import { getCommonValidation } from "../../auth/auth.variables";
import { getFileValidation } from "../../common/common.validate";
import { getAdminUsersFieldValidation } from "./users.variables";

export const getAdminUsersValidation = (locale?: Locale) => {
    const v = getAdminUsersFieldValidation(locale);
    const { zodValidationFilter } = getFileValidation(locale);
    const { zodValidationUserId } = getUuidValidation(locale);
    const auth = getCommonValidation(locale);

    return {
        zodValidationListAdminUsers: zodValidationFilter.extend({
            search: v.zodValidationAdminUsersSearch.optional(),
            role: v.zodValidationAdminUsersRoleFilter.optional(),
            status: v.zodValidationAdminUsersStatus.optional(),
        }),
        zodValidationAdminUserById: z.object({ userId: zodValidationUserId }),
        zodValidationSetAdminUserStatus: z.object({
            userId: zodValidationUserId,
            isActive: v.zodValidationAdminUserIsActive,
        }),
        /**
         * New account made by an admin. The same schema runs in the form and on the server;
         * the server stores only the bcrypt hash of the password.
         */
        zodValidationCreateAdminUser: z
            .object({
                firstName: auth.zodValidationFirstName,
                lastName: auth.zodValidationLastName,
                email: auth.zodValidationEmail,
                phone: auth.zodValidationPhoneNumber,
                role: v.zodValidationAssignableUserRole,
                password: auth.zodValidationPassword,
                confirmPassword: auth.zodValidationConfirmPassword,
            })
            .refine((data) => data.password === data.confirmPassword, {
                message: getAuthValidationMessage(locale, "confirmMismatch"),
                path: ["confirmPassword"],
            }),
        zodValidationSetAdminUserRole: z.object({
            userId: zodValidationUserId,
            role: v.zodValidationAssignableUserRole,
        }),
    };
};

const defaults = getAdminUsersValidation("en");

export const zodValidationListAdminUsers = defaults.zodValidationListAdminUsers;
export const zodValidationAdminUserById = defaults.zodValidationAdminUserById;
export const zodValidationSetAdminUserStatus = defaults.zodValidationSetAdminUserStatus;
export const zodValidationSetAdminUserRole = defaults.zodValidationSetAdminUserRole;
export const zodValidationCreateAdminUser = defaults.zodValidationCreateAdminUser;

export type ZodValidationListAdminUsersInput = z.input<typeof zodValidationListAdminUsers>;
export type ZodValidationListAdminUsers = z.output<typeof zodValidationListAdminUsers>;
export type ZodValidationAdminUserById = z.output<typeof zodValidationAdminUserById>;
export type ZodValidationSetAdminUserStatus = z.output<typeof zodValidationSetAdminUserStatus>;
export type ZodValidationSetAdminUserRole = z.output<typeof zodValidationSetAdminUserRole>;
export type ZodValidationCreateAdminUserInput = z.input<typeof zodValidationCreateAdminUser>;
export type ZodValidationCreateAdminUser = z.output<typeof zodValidationCreateAdminUser>;
