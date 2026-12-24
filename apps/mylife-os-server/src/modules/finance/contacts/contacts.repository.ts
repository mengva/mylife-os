import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

type DbClient = Prisma.TransactionClient | typeof prisma;

const CONTACT_SELECT = {
    id: true,
    name: true,
    nickname: true,
    phone: true,
    email: true,
    note: true,
    isActive: true,
    createdAt: true,
    updatedAt: true,
    avatarAsset: { select: { id: true, storageKey: true } },
    _count: { select: { debts: true } },
} satisfies Prisma.ContactSelect;

export type ContactRow = Prisma.ContactGetPayload<{ select: typeof CONTACT_SELECT }>;

export interface ContactListFilter {
    search?: string;
    includeInactive?: boolean;
}

/** The columns a create or an update writes (undefined = unchanged). */
export interface ContactWriteData {
    name?: string;
    nickname?: string | null;
    phone?: string | null;
    email?: string | null;
    note?: string | null;
    isActive?: boolean;
}

const listWhere = (userId: string, filter: ContactListFilter): Prisma.ContactWhereInput => {
    const term = filter.search?.trim();
    return {
        userId,
        ...(filter.includeInactive ? {} : { isActive: true }),
        ...(term
            ? {
                OR: [
                    { name: { contains: term, mode: "insensitive" } },
                    { nickname: { contains: term, mode: "insensitive" } },
                    { phone: { contains: term } },
                    { email: { contains: term, mode: "insensitive" } },
                ],
            }
            : {}),
    };
};

export class FinanceContactsRepository {
    /** One page of contacts (active first, then by name) and how many match. */
    static findPage(userId: string, filter: ContactListFilter, skip: number, take: number, db: typeof prisma = prisma) {
        const where = listWhere(userId, filter);
        return db.$transaction([
            db.contact.findMany({
                where,
                select: CONTACT_SELECT,
                orderBy: [{ isActive: "desc" }, { name: "asc" }, { id: "asc" }],
                skip,
                take,
            }),
            db.contact.count({ where }),
        ]);
    }

    static findById(userId: string, id: string, db: DbClient = prisma) {
        return db.contact.findFirst({ where: { id, userId }, select: CONTACT_SELECT });
    }

    /** Another contact of the user with this name, ignoring case. */
    static findByName(userId: string, name: string, exceptId?: string, db: DbClient = prisma) {
        return db.contact.findFirst({
            where: {
                userId,
                name: { equals: name, mode: "insensitive" },
                ...(exceptId ? { id: { not: exceptId } } : {}),
            },
            select: { id: true },
        });
    }

    static create(userId: string, data: ContactWriteData & { name: string }, db: DbClient = prisma) {
        return db.contact.create({ data: { ...data, userId }, select: CONTACT_SELECT });
    }

    static update(id: string, data: ContactWriteData, db: DbClient = prisma) {
        return db.contact.update({ where: { id }, data, select: CONTACT_SELECT });
    }

    static setAvatar(id: string, avatarAssetId: string | null, db: DbClient = prisma) {
        return db.contact.update({ where: { id }, data: { avatarAssetId }, select: CONTACT_SELECT });
    }

    /** Linked debts keep the person's name; the database clears their contact link. */
    static delete(id: string, db: DbClient = prisma) {
        return db.contact.delete({ where: { id }, select: { id: true } });
    }

    static transaction<T>(handler: (db: Prisma.TransactionClient) => Promise<T>) {
        return prisma.$transaction(handler, { timeout: 5_000, maxWait: 5_000 });
    }
}
