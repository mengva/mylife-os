import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";
import type { ZodValidationListActivityHistory } from "@/server/packages/schema/settings";

type DbClient = Prisma.TransactionClient | typeof prisma;

const LIST_SELECT = {
    id: true,
    action: true,
    entity: true,
    entityId: true,
    description: true,
    changedFields: true,
    createdAt: true,
} satisfies Prisma.AuditLogSelect;

const DETAIL_SELECT = {
    ...LIST_SELECT,
    oldData: true,
    newData: true,
    ipAddress: true,
    userAgent: true,
} satisfies Prisma.AuditLogSelect;

export type AuditLogListRow = Prisma.AuditLogGetPayload<{ select: typeof LIST_SELECT }>;
export type AuditLogDetailRow = Prisma.AuditLogGetPayload<{ select: typeof DETAIL_SELECT }>;

const buildWhere = (userId: string, filter: ZodValidationListActivityHistory): Prisma.AuditLogWhereInput => {
    const search = filter.search?.trim();
    const entity = filter.entity?.trim();
    return {
        userId,
        ...(filter.action ? { action: filter.action } : {}),
        ...(entity ? { entity: { equals: entity, mode: "insensitive" } } : {}),
        ...(filter.from || filter.to
            ? {
                createdAt: {
                    ...(filter.from ? { gte: new Date(filter.from) } : {}),
                    ...(filter.to ? { lte: new Date(filter.to) } : {}),
                },
            }
            : {}),
        ...(search
            ? {
                OR: [
                    { description: { contains: search, mode: "insensitive" } },
                    { entity: { contains: search, mode: "insensitive" } },
                    { entityId: { contains: search, mode: "insensitive" } },
                ],
            }
            : {}),
    };
};

export class ActivityHistoryRepository {
    static async findPage(userId: string, filter: ZodValidationListActivityHistory) {
        const where = buildWhere(userId, filter);
        const [totalCount, rows] = await prisma.$transaction([
            prisma.auditLog.count({ where }),
            prisma.auditLog.findMany({
                where,
                orderBy: [{ createdAt: "desc" }, { id: "desc" }],
                skip: (filter.page - 1) * filter.limit,
                take: filter.limit,
                select: LIST_SELECT,
            }),
        ]);
        return { totalCount, rows };
    }

    /** Only the user's own entries. */
    static findById(userId: string, id: string) {
        return prisma.auditLog.findFirst({ where: { id, userId }, select: DETAIL_SELECT });
    }

    /** Entity names the user has history for (for the filter). */
    static async findEntities(userId: string): Promise<string[]> {
        const rows = await prisma.auditLog.findMany({
            where: { userId },
            distinct: ["entity"],
            orderBy: { entity: "asc" },
            select: { entity: true },
        });
        return rows.map((row) => row.entity);
    }

    /** Writes one audit entry; pass the transaction client to keep it atomic with the change. */
    static create(data: Prisma.AuditLogUncheckedCreateInput, db: DbClient = prisma) {
        return db.auditLog.create({ data, select: { id: true } });
    }
}
