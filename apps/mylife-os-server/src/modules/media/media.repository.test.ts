import { describe, expect, it, mock } from "bun:test";
import { createPatcher } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ MediaRepository: Repo, UNLINKED_ASSET }, utils, { TRASH_RETENTION_DAYS }] = await Promise.all([
    import("./media.repository"),
    import("./media.utils"),
    import("@workspace/shared/schema/settings"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const DAY_MS = 24 * 60 * 60 * 1000;
// The Prisma schema's links to media_assets (relation names on MediaAsset).
const LINKS = ["songCover", "profileAvatar", "transactionAttachment", "messageAttachments", "songAudio", "contactAvatar", "conversationAvatar", "galleryItem", "dataBackup"];

describe("media timings", () => {
    it("keeps released files longer than the trash keeps items", () => {
        expect(utils.DELETED_MEDIA_RETENTION_MS).toBeGreaterThan(TRASH_RETENTION_DAYS * DAY_MS);
    });
});

describe("UNLINKED_ASSET", () => {
    it("covers every link to media_assets in the Prisma schema", async () => {
        const schema = await Bun.file(new URL("../../../prisma/schema.prisma", import.meta.url)).text();
        const model = schema.slice(schema.indexOf("model MediaAsset {"), schema.indexOf("\n}", schema.indexOf("model MediaAsset {")));
        const links = [...model.matchAll(/^\s+(\w+)\s+\w+(?:\?|\[\])?\s+@relation\("(\w+)"\)/gm)].map((match) => match[1]);
        expect(links.sort()).toEqual([...LINKS].sort());
        expect(Object.keys(UNLINKED_ASSET).sort()).toEqual([...LINKS].sort());
    });
});

describe("MediaRepository", () => {
    it("purges only DELETED files that no row uses any more", async () => {
        const findMany = mock<(args: { where: { OR: Record<string, unknown>[] } }) => Promise<unknown[]>>(async () => []);
        const { prisma } = await import("@/server/config/config.db");
        const original = prisma.mediaAsset.findMany;
        (prisma.mediaAsset as unknown as { findMany: unknown }).findMany = findMany;
        try {
            await Repo.findPurgeable(new Date(1), new Date(2), 10);
        } finally {
            (prisma.mediaAsset as unknown as { findMany: unknown }).findMany = original;
        }
        const [pending, deleted] = findMany.mock.calls[0]![0].where.OR;
        expect(pending).toEqual({ status: "PENDING", createdAt: { lt: new Date(1) } });
        expect(deleted).toEqual({ status: "DELETED", deletedAt: { lt: new Date(2) }, ...UNLINKED_ASSET });
    });

    it("releases READY files nothing uses, unchanged since the cut-off", async () => {
        const updateMany = mock<(args: Record<string, unknown>) => Promise<{ count: number }>>(async () => ({ count: 2 }));
        const { prisma } = await import("@/server/config/config.db");
        const original = prisma.mediaAsset.updateMany;
        (prisma.mediaAsset as unknown as { updateMany: unknown }).updateMany = updateMany;
        const before = new Date(10);
        const now = new Date(20);
        try {
            expect(await Repo.markOrphansDeleted(before, now)).toBe(2);
        } finally {
            (prisma.mediaAsset as unknown as { updateMany: unknown }).updateMany = original;
        }
        expect(updateMany.mock.calls[0]![0]).toEqual({
            where: { status: "READY", updatedAt: { lt: before }, ...UNLINKED_ASSET },
            data: { status: "DELETED", deletedAt: now },
        });
    });

    it("finds a contact photo only when it is in use on a contact of the user", async () => {
        const { prisma } = await import("@/server/config/config.db");
        const findFirst = mock<(args: { where: unknown }) => Promise<null>>(async () => null);
        const { patch, restore } = createPatcher();
        patch(prisma.mediaAsset, "findFirst", findFirst);
        try {
            await Repo.findContactPhoto(USER, "a");
        } finally {
            restore();
        }
        expect(findFirst.mock.calls[0]![0].where).toEqual({ id: "a", userId: USER, status: "READY", contactAvatar: { is: { userId: USER } } });
    });

    it("finds a receipt only when it is on a transaction of the user", async () => {
        const { prisma } = await import("@/server/config/config.db");
        const findFirst = mock<(args: { where: unknown }) => Promise<null>>(async () => null);
        const { patch, restore } = createPatcher();
        patch(prisma.mediaAsset, "findFirst", findFirst);
        try {
            await Repo.findReceipt(USER, "a");
        } finally {
            restore();
        }
        expect(findFirst.mock.calls[0]![0].where).toEqual({ id: "a", userId: USER, status: "READY", transactionAttachment: { is: { userId: USER } } });
    });

    it("lists only public, uploaded images under the prefix, after the last id", async () => {
        const { prisma } = await import("@/server/config/config.db");
        const findMany = mock<(args: Record<string, unknown>) => Promise<unknown[]>>(async () => []);
        const { patch, restore } = createPatcher();
        patch(prisma.mediaAsset, "findMany", findMany);
        try {
            await Repo.findPublicImages("app/contacts/", 100, "last");
        } finally {
            restore();
        }
        expect(findMany.mock.calls[0]![0]).toMatchObject({
            where: { isPrivate: false, resourceType: "image", status: { not: "PENDING" }, storageKey: { startsWith: "app/contacts/" }, id: { gt: "last" } },
            orderBy: { id: "asc" },
            take: 100,
        });
    });

    it("reclaims only the user's files that still exist, back to READY", async () => {
        const findMany = mock(async () => [{ id: "a" }]);
        const updateMany = mock(async () => ({ count: 1 }));
        const db = { mediaAsset: { findMany, updateMany } };
        expect(await Repo.reclaim(USER, ["a", "gone"], db as never)).toEqual(["a"]);
        expect(findMany.mock.calls[0]).toEqual([{ where: { id: { in: ["a", "gone"] }, userId: USER, status: { not: "PENDING" } }, select: { id: true } }] as never);
        expect(updateMany.mock.calls[0]).toEqual([{ where: { id: { in: ["a"] } }, data: { status: "READY", deletedAt: null } }] as never);
        expect(await Repo.reclaim(USER, [], db as never)).toEqual([]);
    });

    it("adopts an old file row: reuses the user's asset with that key, else makes a READY one", async () => {
        const file = { storageKey: "k/1", fileName: "bill.pdf", mimeType: "application/pdf", sizeBytes: 9n, createdAt: new Date(5), isPrivate: true };
        const create = mock(async () => ({ id: "new" }));
        const existing = { mediaAsset: { findFirst: async () => ({ id: "old" }), create } };
        expect(await Repo.adoptLegacyFile(USER, file, existing as never)).toBe("old");
        expect(create).not.toHaveBeenCalled();

        const fresh = { mediaAsset: { findFirst: async () => null, create } };
        expect(await Repo.adoptLegacyFile(USER, file, fresh as never)).toBe("new");
        expect(create.mock.calls[0]).toEqual([{
            data: {
                userId: USER, kind: "DOCUMENT", status: "READY", storageKey: "k/1", resourceType: "raw", isPrivate: true,
                fileName: "bill.pdf", mimeType: "application/pdf", sizeBytes: 9n, createdAt: new Date(5),
            },
            select: { id: true },
        }] as never);
    });
});

describe("legacyFileFacts", () => {
    it('follows the MIME type like the phase 3 migration (audio and video under "video")', () => {
        expect(utils.legacyFileFacts("image/png")).toEqual({ kind: "IMAGE", resourceType: "image" });
        expect(utils.legacyFileFacts("audio/mpeg")).toEqual({ kind: "AUDIO", resourceType: "video" });
        expect(utils.legacyFileFacts("video/mp4")).toEqual({ kind: "AUDIO", resourceType: "video" });
        expect(utils.legacyFileFacts("application/pdf")).toEqual({ kind: "DOCUMENT", resourceType: "raw" });
    });
});

describe("files deleted for good", () => {
    it("are only the user's own that nothing uses, and are found again however long ago", async () => {
        const { prisma } = await import("@/server/config/config.db");
        const updateMany = mock<(args: Record<string, unknown>) => Promise<unknown>>(async () => ({ count: 1 }));
        const findMany = mock<(args: Record<string, unknown>) => Promise<unknown[]>>(async () => []);
        const { patch, restore } = createPatcher();
        patch(prisma.mediaAsset, "updateMany", updateMany);
        patch(prisma.mediaAsset, "findMany", findMany);
        try {
            await Repo.discard(USER, ["a"]);
            await Repo.discard(USER, []);
            await Repo.findDiscarded(["a"]);
        } finally {
            restore();
        }
        expect(updateMany.mock.calls).toEqual([[{
            where: { id: { in: ["a"] }, userId: USER, ...UNLINKED_ASSET },
            data: { status: "DELETED", deletedAt: new Date(0) },
        }]]);
        expect(findMany.mock.calls[0]![0].where).toEqual({ id: { in: ["a"] }, status: "DELETED", deletedAt: new Date(0), ...UNLINKED_ASSET });
    });
});

describe("who may download the audio of a song", () => {
    it("only the owner of the song", async () => {
        const { prisma } = await import("@/server/config/config.db");
        const findFirst = mock<(args: { where: unknown }) => Promise<null>>(async () => null);
        const { patch, restore } = createPatcher();
        patch(prisma.mediaAsset, "findFirst", findFirst);
        try {
            await Repo.findSongAudio(USER, "a");
        } finally {
            restore();
        }
        expect(findFirst.mock.calls[0]![0].where).toEqual({ id: "a", status: "READY", songAudio: { is: { userId: USER } } });
    });
});

describe("who may see a chat file", () => {
    it("people in a conversation with a message that has it, and its owner when it is in their library", async () => {
        const { prisma } = await import("@/server/config/config.db");
        const findFirst = mock<(args: { where: unknown }) => Promise<null>>(async () => null);
        const { patch, restore } = createPatcher();
        patch(prisma.mediaAsset, "findFirst", findFirst);
        try {
            await Repo.findChatFile(USER, "a");
        } finally {
            restore();
        }
        expect(findFirst.mock.calls[0]![0].where).toEqual({
            id: "a", status: "READY", kind: { in: ["IMAGE", "VIDEO"] },
            OR: [
                { messageAttachments: { some: { message: { deletedAt: null, conversation: { participants: { some: { userId: USER, leftAt: null } } } } } } },
                { galleryItem: { is: { userId: USER, deletedAt: null } } },
            ],
        });
    });

    it("the original can be downloaded only by the one who has it in their library, not by a chat or from the trash", async () => {
        const { prisma } = await import("@/server/config/config.db");
        const findFirst = mock<(args: { where: unknown }) => Promise<null>>(async () => null);
        const { patch, restore } = createPatcher();
        patch(prisma.mediaAsset, "findFirst", findFirst);
        try {
            await Repo.findLibraryFile(USER, "a");
        } finally {
            restore();
        }
        expect(findFirst.mock.calls[0]![0].where).toEqual({
            id: "a", status: "READY", kind: { in: ["IMAGE", "VIDEO"] }, galleryItem: { is: { userId: USER, deletedAt: null } },
        });
    });

    it("only files of the user's own library can be listed or sent from it", async () => {
        const { prisma } = await import("@/server/config/config.db");
        const items = mock<(args: Record<string, unknown>) => Promise<unknown[]>>(async () => []);
        const assets = mock<(args: Record<string, unknown>) => Promise<unknown[]>>(async () => []);
        const { patch, restore } = createPatcher();
        patch(prisma.galleryItem, "findMany", items);
        patch(prisma.mediaAsset, "findMany", assets);
        try {
            await Repo.findLibrary(USER, 24, "VIDEO", "last");
            await Repo.findLibraryAssets(USER, ["a"]);
        } finally {
            restore();
        }
        expect(items.mock.calls[0]![0]).toMatchObject({
            where: { userId: USER, deletedAt: null, asset: { is: { status: "READY", kind: "VIDEO" } } }, take: 25, cursor: { id: "last" }, skip: 1,
        });
        expect(assets.mock.calls[0]![0]).toMatchObject({ where: { userId: USER, status: "READY", galleryItem: { is: { userId: USER, deletedAt: null } } } });
    });
});
