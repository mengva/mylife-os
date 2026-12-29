import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

type DbClient = Prisma.TransactionClient | typeof prisma;

/** The most devices that are shown at once, the last used first. */
const MAX_DEVICES = 50;

/** Never select credentials, tokens or soft-delete internals here. */
export const PROFILE_SELECT = {
    id: true,
    email: true,
    phone: true,
    role: true,
    firstName: true,
    lastName: true,
    englishFirstName: true,
    englishLastName: true,
    nationality: true,
    ethnicGroup: true,
    religion: true,
    countryName: true,
    provinceName: true,
    districtName: true,
    villageName: true,
    createdAt: true,
    profile: {
        select: {
            dateOfBirth: true,
            gender: true,
            bio: true,
            avatarAsset: { select: { id: true, storageKey: true } },
        },
    },
} satisfies Prisma.userSelect;

export type ProfileRow = Prisma.userGetPayload<{ select: typeof PROFILE_SELECT }>;

export type ProfileUserData = Pick<
    Prisma.userUncheckedUpdateInput,
    | "firstName"
    | "lastName"
    | "englishFirstName"
    | "englishLastName"
    | "nationality"
    | "ethnicGroup"
    | "religion"
    | "countryName"
    | "provinceName"
    | "districtName"
    | "villageName"
>;

export interface ProfileDetailsData {
    dateOfBirth: Date | null;
    gender: string | null;
    bio: string | null;
}

export class ProfileRepository {
    static findById(userId: string, db: DbClient = prisma) {
        return db.user.findFirst({ where: { id: userId, deletedAt: null }, select: PROFILE_SELECT });
    }

    static updateUser(userId: string, data: ProfileUserData, db: DbClient = prisma) {
        return db.user.update({ where: { id: userId }, data, select: { id: true } });
    }

    static upsertDetails(userId: string, data: ProfileDetailsData, db: DbClient = prisma) {
        return db.userProfile.upsert({
            where: { userId },
            create: { userId, ...data },
            update: data,
            select: { id: true },
        });
    }

    /**
     * Sets (or with null removes) the uploaded avatar; creates the profile row when the user
     * has none yet.
     */
    static setAvatar(userId: string, avatarAssetId: string | null, db: DbClient = prisma) {
        return db.userProfile.upsert({
            where: { userId },
            create: { userId, avatarAssetId },
            update: { avatarAssetId },
            select: { id: true },
        });
    }

    /** Sign-in overview: open sessions, trusted devices, newest sign-in. */
    static async findSecurity(userId: string) {
        const now = new Date();
        const [activeSessions, trustedDevices, lastSession] = await prisma.$transaction([
            prisma.userSession.count({ where: { userId, revokedAt: null, expiresAt: { gt: now } } }),
            prisma.userDevice.count({ where: { userId, isTrusted: true, revokedAt: null } }),
            prisma.userSession.findFirst({
                where: { userId },
                orderBy: { createdAt: "desc" },
                select: { createdAt: true },
            }),
        ]);
        return { activeSessions, trustedDevices, lastSignInAt: lastSession?.createdAt ?? null };
    }

    /** The devices that can sign in without a code. Never select the key or the fingerprint here. */
    static findTrustedDevices(userId: string) {
        return prisma.userDevice.findMany({
            where: { userId, isTrusted: true, revokedAt: null },
            orderBy: [{ lastUsedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
            take: MAX_DEVICES,
            select: { id: true, userAgent: true, lastUsedAt: true },
        });
    }

    static transaction<T>(handler: (db: Prisma.TransactionClient) => Promise<T>) {
        return prisma.$transaction(handler);
    }
}
