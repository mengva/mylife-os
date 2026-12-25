import { localizedInput, permissionProcedure, router } from "@/server/server/trpc/trpc.procedures";
import { getAdminUsersValidation } from "@workspace/shared/schema/admin";
import type { Locale } from "@workspace/shared/locale/common";
import { tRPCAdminUsersController as Controller } from "./users.controller";

// Request schemas per locale, built once. `localizedInput` returns validation errors in the
// request's language; `.input` (English schema) gives each procedure its typed input.
const schemas = {
    en: getAdminUsersValidation("en"),
    lo: getAdminUsersValidation("lo"),
    th: getAdminUsersValidation("th"),
    zh: getAdminUsersValidation("zh"),
} satisfies Record<Locale, ReturnType<typeof getAdminUsersValidation>>;

type SchemaKey = keyof (typeof schemas)["en"];

const validate = (key: SchemaKey) => localizedInput((locale) => schemas[locale][key]);

/**
 * Each procedure checks its permission (shared ROLE_PERMISSIONS) before validating the input;
 * the services then check the role hierarchy against the target user.
 */
export const tRPCAdminUsersRouter = router({
    list: permissionProcedure("user:read")
        .use(validate("zodValidationListAdminUsers"))
        .input(schemas.en.zodValidationListAdminUsers)
        .query(({ ctx, input }) => Controller.list(ctx, input)),
    create: permissionProcedure("user:create")
        .use(validate("zodValidationCreateAdminUser"))
        .input(schemas.en.zodValidationCreateAdminUser)
        .mutation(({ ctx, input }) => Controller.create(ctx, input)),
    setStatus: permissionProcedure("user:update-status")
        .use(validate("zodValidationSetAdminUserStatus"))
        .input(schemas.en.zodValidationSetAdminUserStatus)
        .mutation(({ ctx, input }) => Controller.setStatus(ctx, input)),
    setRole: permissionProcedure("user:update-role")
        .use(validate("zodValidationSetAdminUserRole"))
        .input(schemas.en.zodValidationSetAdminUserRole)
        .mutation(({ ctx, input }) => Controller.setRole(ctx, input)),
    revokeSessions: permissionProcedure("user:revoke-sessions")
        .use(validate("zodValidationAdminUserById"))
        .input(schemas.en.zodValidationAdminUserById)
        .mutation(({ ctx, input }) => Controller.revokeSessions(ctx, input)),
});
