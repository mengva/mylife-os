import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";
import { BcryptHelper } from "@/server/utils/util.bcrypt";
import { closeUserSockets } from "@/server/utils/util.wsRegistry";
import type {
    ZodValidationCreateAdminUser,
    ZodValidationListAdminUsers,
    ZodValidationSetAdminUserRole,
    ZodValidationSetAdminUserStatus,
} from "@workspace/shared/schema/admin";
import { getAdminMessage, type AdminMessageKey } from "@/server/locales/admin/locale.admin";
import { ActivityHistoryRepository } from "@/server/modules/settings/activity-history/activity-history.repository";
import { adminError, type AdminActor } from "../admin.utils";
import { AdminUsersRepository as Repo, type AdminUserListRow, type AdminUserTargetRow } from "./users.repository";
import { checkCanAssignRole, checkCanCreateWithRole, checkCanManage, type PolicyDenial } from "./users.policy";
import type { AdminUserCreatedDto, AdminUserItemDto, AdminUsersPageDto } from "./users.type";

const toItemDto = (row: AdminUserListRow): AdminUserItemDto => ({
    id: row.id,
    email: row.email,
    phone: row.phone,
    firstName: row.firstName,
    lastName: row.lastName,
    role: row.role,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    lastActiveAt: row.userSessions[0]?.lastUsedAt?.toISOString() ?? null,
    activeSessionCount: row._count.userSessions,
});

const isUniqueViolation = (error: unknown): boolean =>
    typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";

const deny = (actor: AdminActor, denial: PolicyDenial | null) => {
    if (denial) adminError(actor, denial.key, denial.code);
};

/** Loads the target user inside the transaction, or throws NOT_FOUND. */
const loadTarget = async (actor: AdminActor, userId: string, db: Prisma.TransactionClient) => {
    const target = await Repo.findTarget(userId, db);
    if (!target) return adminError(actor, "userNotFound", "NOT_FOUND");
    return target;
};

/** Audit entry written by the actor about the target user (shown in the actor's activity history). */
const writeAudit = (
    actor: AdminActor,
    targetId: string,
    description: AdminMessageKey,
    change: { changedFields: string[]; oldData?: Prisma.InputJsonObject; newData: Prisma.InputJsonObject },
    db: Prisma.TransactionClient,
    action: "CREATE" | "UPDATE" = "UPDATE"
) =>
    ActivityHistoryRepository.create(
        {
            userId: actor.userId,
            action,
            entity: "user",
            entityId: targetId,
            ...change,
            description: getAdminMessage(actor.locale, description),
            ipAddress: actor.ipAddress,
            userAgent: actor.userAgent,
        },
        db
    );

export class AdminUsersServices {
    static async list(input: ZodValidationListAdminUsers): Promise<AdminUsersPageDto> {
        const { totalCount, rows } = await Repo.findPage(input);
        const pageCount = Math.max(1, Math.ceil(totalCount / input.limit));
        const currentPage = input.page;
        return {
            meta: {
                currentPage,
                pageCount,
                totalCount,
                previousPage: currentPage > 1 ? currentPage - 1 : null,
                nextPage: currentPage < pageCount ? currentPage + 1 : null,
            },
            result: rows.map(toItemDto),
        };
    }

    /**
     * Creates an active account with a bcrypt password. The user signs in normally and
     * confirms the new device with the email code, like every other account.
     */
    static async create(actor: AdminActor, input: ZodValidationCreateAdminUser): Promise<AdminUserCreatedDto> {
        deny(actor, checkCanCreateWithRole(actor, input.role));

        const email = input.email.trim().toLowerCase();
        const taken = await Repo.findTaken(email, input.phone);
        if (taken.email) adminError(actor, "emailTaken", "CONFLICT");
        if (taken.phone) adminError(actor, "phoneTaken", "CONFLICT");

        const passwordHash = await BcryptHelper.bcryptHash(input.password);
        const profile = {
            firstName: input.firstName.trim(),
            lastName: input.lastName.trim(),
            email,
            phone: input.phone,
            role: input.role,
        };

        try {
            return await prisma.$transaction(async (db) => {
                const { id } = await Repo.create({ ...profile, passwordHash }, db);
                await writeAudit(
                    actor,
                    id,
                    "auditUserCreated",
                    { changedFields: Object.keys(profile), newData: profile },
                    db,
                    "CREATE"
                );
                return { id, ...profile, isActive: true };
            });
        } catch (error) {
            // Same email / phone saved by another request between the check and the insert
            if (isUniqueViolation(error)) {
                const target = String((error as { meta?: { target?: unknown } }).meta?.target ?? "");
                return adminError(actor, target.includes("phone") ? "phoneTaken" : "emailTaken", "CONFLICT");
            }
            throw error;
        }
    }

    /** Deactivating also signs the user out of every device and ends their live connections. */
    static async setStatus(actor: AdminActor, input: ZodValidationSetAdminUserStatus): Promise<AdminUserTargetRow> {
        const user = await prisma.$transaction(async (db) => {
            const target = await loadTarget(actor, input.userId, db);
            deny(actor, checkCanManage(actor, target));
            if (target.isActive === input.isActive) return target;

            const updated = await Repo.updateStatus(target.id, input.isActive, db);
            if (!input.isActive) await Repo.revokeSessions(target.id, db);
            await writeAudit(
                actor,
                target.id,
                input.isActive ? "auditUserActivated" : "auditUserDeactivated",
                { changedFields: ["isActive"], oldData: { isActive: target.isActive }, newData: { isActive: input.isActive } },
                db
            );
            return updated;
        });
        if (!input.isActive) closeUserSockets(user.id, "Account deactivated");
        return user;
    }

    static setRole(actor: AdminActor, input: ZodValidationSetAdminUserRole): Promise<AdminUserTargetRow> {
        return prisma.$transaction(async (db) => {
            const target = await loadTarget(actor, input.userId, db);
            deny(actor, checkCanAssignRole(actor, target, input.role));
            if (target.role === input.role) return target;

            const updated = await Repo.updateRole(target.id, input.role, db);
            await writeAudit(
                actor,
                target.id,
                "auditUserRoleUpdated",
                { changedFields: ["role"], oldData: { role: target.role }, newData: { role: input.role } },
                db
            );
            return updated;
        });
    }

    static async revokeSessions(actor: AdminActor, userId: string): Promise<{ revokedCount: number }> {
        const result = await prisma.$transaction(async (db) => {
            const target = await loadTarget(actor, userId, db);
            deny(actor, checkCanManage(actor, target));

            const revokedCount = await Repo.revokeSessions(target.id, db);
            if (revokedCount > 0) {
                await writeAudit(
                    actor,
                    target.id,
                    "auditUserSessionsRevoked",
                    { changedFields: ["sessions"], oldData: { activeSessions: revokedCount }, newData: { activeSessions: 0 } },
                    db
                );
            }
            return { revokedCount };
        });
        closeUserSockets(userId, "Sessions revoked");
        return result;
    }
}
