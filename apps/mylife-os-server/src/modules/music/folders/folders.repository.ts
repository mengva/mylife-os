import { prisma } from "@/server/config/config.db";
import type { Prisma } from "@/server/generated/client";

const FOLDER_SELECT = {
    id: true,
    name: true,
    _count: { select: { songs: true } },
} satisfies Prisma.SongFolderSelect;

export type SongFolderRow = Prisma.SongFolderGetPayload<{ select: typeof FOLDER_SELECT }>;

export class MusicFoldersRepository {
    static findAll(userId: string) {
        return prisma.songFolder.findMany({
            where: { userId },
            select: FOLDER_SELECT,
            orderBy: [{ name: "asc" }, { id: "asc" }],
        });
    }

    /** The caller's folder, or null when it does not exist or belongs to someone else. */
    static findById(userId: string, id: string) {
        return prisma.songFolder.findFirst({ where: { id, userId }, select: FOLDER_SELECT });
    }

    static findByName(userId: string, name: string) {
        return prisma.songFolder.findFirst({
            where: { userId, name: { equals: name, mode: "insensitive" } },
            select: { id: true },
        });
    }

    static create(userId: string, name: string) {
        return prisma.songFolder.create({ data: { userId, name }, select: FOLDER_SELECT });
    }

    /** count is 0 when the folder is not the caller's. */
    static rename(userId: string, id: string, name: string) {
        return prisma.songFolder.updateMany({ where: { id, userId }, data: { name } });
    }

    /** The songs stay: the database only takes them out of the folder. count is 0 when it is not the caller's. */
    static delete(userId: string, id: string) {
        return prisma.songFolder.deleteMany({ where: { id, userId } });
    }
}
