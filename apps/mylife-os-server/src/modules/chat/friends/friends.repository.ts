import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";
import { ACTIVE_USER_WHERE, CHAT_USER_SELECT, orderPair } from "../chat.utils";

type DbClient = Prisma.TransactionClient | typeof prisma;

const FRIENDSHIP_SELECT = {
    id: true,
    userAId: true,
    userBId: true,
    requestedById: true,
    status: true,
    respondedAt: true,
    acceptanceSeenAt: true,
    createdAt: true,
    updatedAt: true,
    userA: { select: CHAT_USER_SELECT },
    userB: { select: CHAT_USER_SELECT },
} satisfies Prisma.FriendshipSelect;

export type FriendshipRow = Prisma.FriendshipGetPayload<{ select: typeof FRIENDSHIP_SELECT }>;

export class ChatFriendsRepository {
    static findActiveUserByEmail(email: string) {
        return prisma.user.findFirst({
            where: { ...ACTIVE_USER_WHERE, email: { equals: email, mode: "insensitive" } },
            select: CHAT_USER_SELECT,
        });
    }

    static findActiveUserByPhone(phones: string[]) {
        return prisma.user.findFirst({
            where: { ...ACTIVE_USER_WHERE, phone: { in: phones } },
            select: CHAT_USER_SELECT,
        });
    }

    static findActiveUser(userId: string) {
        return prisma.user.findFirst({ where: { ...ACTIVE_USER_WHERE, id: userId }, select: CHAT_USER_SELECT });
    }

    static findPair(a: string, b: string, db: DbClient = prisma) {
        const [userAId, userBId] = orderPair(a, b);
        return db.friendship.findUnique({ where: { userAId_userBId: { userAId, userBId } }, select: FRIENDSHIP_SELECT });
    }

    static findById(id: string, db: DbClient = prisma) {
        return db.friendship.findUnique({ where: { id }, select: FRIENDSHIP_SELECT });
    }

    /** Every friendship row that involves the user (any status). */
    static findAllForUser(userId: string) {
        return prisma.friendship.findMany({
            where: { OR: [{ userAId: userId }, { userBId: userId }] },
            select: FRIENDSHIP_SELECT,
            orderBy: { updatedAt: "desc" },
        });
    }

    /** Ids of the user's accepted friends. */
    static async findFriendIds(userId: string): Promise<string[]> {
        const rows = await prisma.friendship.findMany({
            where: { status: "ACCEPTED", OR: [{ userAId: userId }, { userBId: userId }] },
            select: { userAId: true, userBId: true },
        });
        return rows.map((r) => (r.userAId === userId ? r.userBId : r.userAId));
    }

    static create(requesterId: string, targetId: string, db: DbClient = prisma) {
        const [userAId, userBId] = orderPair(requesterId, targetId);
        return db.friendship.create({
            data: { userAId, userBId, requestedById: requesterId, status: "PENDING" },
            select: FRIENDSHIP_SELECT,
        });
    }

    static update(id: string, data: Prisma.FriendshipUpdateInput, db: DbClient = prisma) {
        return db.friendship.update({ where: { id }, data, select: FRIENDSHIP_SELECT });
    }

    /** Marks accepted requests as seen. Only rows the requester sent and has not seen yet. */
    static markAcceptancesSeen(requesterId: string, ids: string[]) {
        return prisma.friendship.updateMany({
            where: { id: { in: ids }, requestedById: requesterId, status: "ACCEPTED", acceptanceSeenAt: null },
            data: { acceptanceSeenAt: new Date() },
        });
    }

    static delete(id: string, db: DbClient = prisma) {
        return db.friendship.delete({ where: { id }, select: { id: true } });
    }

    static deletePair(a: string, b: string, db: DbClient = prisma) {
        const [userAId, userBId] = orderPair(a, b);
        return db.friendship.deleteMany({ where: { userAId, userBId } });
    }

    // ---------------------------------------------------------------- blocks

    /** True if either user blocked the other. */
    static async isBlockedEitherWay(a: string, b: string, db: DbClient = prisma): Promise<boolean> {
        const count = await db.userBlock.count({
            where: { OR: [{ blockerId: a, blockedId: b }, { blockerId: b, blockedId: a }] },
        });
        return count > 0;
    }

    static findBlock(blockerId: string, blockedId: string) {
        return prisma.userBlock.findUnique({ where: { blockerId_blockedId: { blockerId, blockedId } } });
    }

    static findBlockedUsers(blockerId: string) {
        return prisma.userBlock.findMany({
            where: { blockerId },
            select: { blocked: { select: CHAT_USER_SELECT } },
            orderBy: { createdAt: "desc" },
        });
    }

    static upsertBlock(blockerId: string, blockedId: string, db: DbClient = prisma) {
        return db.userBlock.upsert({
            where: { blockerId_blockedId: { blockerId, blockedId } },
            create: { blockerId, blockedId },
            update: {},
        });
    }

    static deleteBlock(blockerId: string, blockedId: string) {
        return prisma.userBlock.deleteMany({ where: { blockerId, blockedId } });
    }

    /** Blocks the user and removes the friendship (any status) in one transaction. */
    static blockAndUnfriend(blockerId: string, blockedId: string) {
        return prisma.$transaction(async (tx) => {
            await ChatFriendsRepository.upsertBlock(blockerId, blockedId, tx);
            await ChatFriendsRepository.deletePair(blockerId, blockedId, tx);
        });
    }
}
