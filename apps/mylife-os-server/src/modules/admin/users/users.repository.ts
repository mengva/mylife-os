import { prisma } from "@/server/config/config.db";
import type { Prisma, UserRole } from "@/server/generated/client";
import type { ZodValidationListAdminUsers } from "@workspace/shared/schema/admin";

type DbClient = Prisma.TransactionClient | typeof prisma;

/** Sessions that can still be used. */
const activeSessionWhere = (now: Date): Prisma.UserSessionWhereInput => ({
    revokedAt: null,
    expiresAt: { gt: now },
});

const listSelect = (now: Date) =>
    ({
        id: true,
        email: true,
        phone: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        createdAt: true,
        userSessions: {
            where: { lastUsedAt: { not: null } },
            orderBy: { lastUsedAt: "desc" },
            take: 1,
            select: { lastUsedAt: true },
        },
        _count: { select: { userSessions: { where: activeSessionWhere(now) } } },
    }) satisfies Prisma.userSelect;

export type AdminUserListRow = Prisma.userGetPayload<{ select: ReturnType<typeof listSelect> }>;

const TARGET_SELECT = { id: true, role: true, isActive: true } satisfies Prisma.userSelect;
export type AdminUserTargetRow = Prisma.userGetPayload<{ select: typeof TARGET_SELECT }>;

const buildWhere = (filter: ZodValidationListAdminUsers): Prisma.userWhereInput => {
    const search = filter.search?.trim();
    return {
        deletedAt: null,
        ...(filter.role ? { role: filter.role } : {}),
        ...(filter.status ? { isActive: filter.status === "ACTIVE" } : {}),
        ...(search
            ? {
                OR: [
                    { email: { contains: search, mode: "insensitive" } },
                    { phone: { contains: search } },
                    { firstName: { contains: search, mode: "insensitive" } },
                    { lastName: { contains: search, mode: "insensitive" } },
                ],
            }
            : {}),
    };
};

export class AdminUsersRepository {
    static async findPage(filter: ZodValidationListAdminUsers) {
        const now = new Date();
        const where = buildWhere(filter);
        const [totalCount, rows] = await prisma.$transaction([
            prisma.user.count({ where }),
            prisma.user.findMany({
                where,
                orderBy: [{ createdAt: "desc" }, { id: "desc" }],
                skip: (filter.page - 1) * filter.limit,
                take: filter.limit,
                select: listSelect(now),
            }),
        ]);
        return { totalCount, rows };
    }

    /** One user (not deleted), with only the fields the permission checks need. */
    static findTarget(userId: string, db: DbClient = prisma) {
        return db.user.findFirst({ where: { id: userId, deletedAt: null }, select: TARGET_SELECT });
    }

    static updateStatus(userId: string, isActive: boolean, db: DbClient = prisma) {
        return db.user.update({ where: { id: userId }, data: { isActive }, select: TARGET_SELECT });
    }

    static updateRole(userId: string, role: UserRole, db: DbClient = prisma) {
        return db.user.update({ where: { id: userId }, data: { role }, select: TARGET_SELECT });
    }

    /** Which of the email / phone are already used (by any account, deleted ones too: both columns are unique). */
    static async findTaken(email: string, phone: string, db: DbClient = prisma) {
        const rows = await db.user.findMany({
            where: { OR: [{ email: { equals: email, mode: "insensitive" } }, { phone }] },
            select: { email: true, phone: true },
        });
        return {
            email: rows.some((row) => row.email.toLowerCase() === email.toLowerCase()),
            phone: rows.some((row) => row.phone === phone),
        };
    }

    /** Creates the user with its password hash. */
    static create(
        data: { firstName: string; lastName: string; email: string; phone: string; role: UserRole; passwordHash: string },
        db: DbClient = prisma
    ) {
        const { passwordHash, ...user } = data;
        return db.user.create({
            data: { ...user, userCredentials: { create: { password: passwordHash } } },
            select: { id: true },
        });
    }

    /** Revokes every session that is not revoked yet; returns how many. */
    static async revokeSessions(userId: string, db: DbClient = prisma): Promise<number> {
        const { count } = await db.userSession.updateMany({
            where: { userId, revokedAt: null },
            data: { revokedAt: new Date() },
        });
        return count;
    }
}
