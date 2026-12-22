import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

type DbClient = Prisma.TransactionClient | typeof prisma;

export const PREFERENCES_SELECT = {
    id: true,
    currencyCode: true,
    locale: true,
    timezone: true,
    dateFormat: true,
    theme: true,
    weekStartsOn: true,
    updatedAt: true,
} satisfies Prisma.UserSettingSelect;

export type PreferencesRow = Prisma.UserSettingGetPayload<{ select: typeof PREFERENCES_SELECT }>;

export type PreferencesData = Pick<
    Prisma.UserSettingUncheckedCreateInput,
    "currencyCode" | "locale" | "timezone" | "dateFormat" | "theme" | "weekStartsOn"
>;

export class PreferencesRepository {
    static findByUserId(userId: string, db: DbClient = prisma) {
        return db.userSetting.findUnique({ where: { userId }, select: PREFERENCES_SELECT });
    }

    /** One settings row per user (`userId` is unique). */
    static upsert(userId: string, data: PreferencesData, db: DbClient = prisma) {
        return db.userSetting.upsert({
            where: { userId },
            create: { userId, ...data },
            update: data,
            select: PREFERENCES_SELECT,
        });
    }

    static transaction<T>(handler: (db: Prisma.TransactionClient) => Promise<T>) {
        return prisma.$transaction(handler);
    }
}
