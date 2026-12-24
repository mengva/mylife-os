import type { MyContext } from "@/server/server/trpc/trpc.context";
import type {
    ZodValidationAdminUserById,
    ZodValidationCreateAdminUser,
    ZodValidationListAdminUsers,
    ZodValidationSetAdminUserRole,
    ZodValidationSetAdminUserStatus,
} from "@workspace/shared/schema/admin";
import { adminSuccess, runAdmin, toAdminActor } from "../../admin.utils";
import { AdminUsersServices as Services } from "../users.services";

export class tRPCAdminUsersController {
    static list(ctx: MyContext, input: ZodValidationListAdminUsers) {
        const actor = toAdminActor(ctx);
        return runAdmin(actor, () => Services.list(input));
    }

    static create(ctx: MyContext, input: ZodValidationCreateAdminUser) {
        const actor = toAdminActor(ctx);
        return runAdmin(actor, async () => adminSuccess(actor, "userCreated", await Services.create(actor, input)));
    }

    static setStatus(ctx: MyContext, input: ZodValidationSetAdminUserStatus) {
        const actor = toAdminActor(ctx);
        return runAdmin(actor, async () =>
            adminSuccess(actor, input.isActive ? "userActivated" : "userDeactivated", await Services.setStatus(actor, input))
        );
    }

    static setRole(ctx: MyContext, input: ZodValidationSetAdminUserRole) {
        const actor = toAdminActor(ctx);
        return runAdmin(actor, async () => adminSuccess(actor, "userRoleUpdated", await Services.setRole(actor, input)));
    }

    static revokeSessions(ctx: MyContext, input: ZodValidationAdminUserById) {
        const actor = toAdminActor(ctx);
        return runAdmin(actor, async () =>
            adminSuccess(actor, "userSessionsRevoked", await Services.revokeSessions(actor, input.userId))
        );
    }
}
