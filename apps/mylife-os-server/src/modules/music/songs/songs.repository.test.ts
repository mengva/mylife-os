import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ MusicSongsRepository: Repo }, { prisma }] = await Promise.all([
    import("./songs.repository"),
    import("@/server/config/config.db"),
]);

const { patch, restore } = createPatcher();
afterEach(restore);

const USER = "11111111-1111-4111-8111-111111111111";
const SONG = "55555555-5555-4555-8555-555555555555";

/** A db client that records the arguments of each call. */
const fakeDb = () => {
    const calls: Record<string, unknown[]> = {};
    const record = (name: string) => mock(async (args: unknown) => {
        calls[name] = [args];
        return null;
    });
    const db = {
        song: { findFirst: record("findFirst"), create: record("create"), update: record("update"), delete: record("delete") },
        songVersion: { create: record("createVersion") },
        songFolder: { findFirst: record("findFolder") },
    };
    return { db: db as never, calls };
};

describe("MusicSongsRepository", () => {
    it("finds a song only among the caller's own songs", async () => {
        const { db, calls } = fakeDb();
        await Repo.findById(USER, SONG, db);
        expect(calls.findFirst?.[0]).toMatchObject({ where: { id: SONG, userId: USER } });
    });

    it("creates a song for the caller with its lyrics as version 1 and the styles summed up in genre", async () => {
        const { db, calls } = fakeDb();
        await Repo.create(USER, { title: "ດອກຈຳປາ", styles: ["Ballad", "Khaen"], lyrics: "a\nb" }, db);
        expect(calls.create?.[0]).toMatchObject({
            data: {
                userId: USER, title: "ດອກຈຳປາ", styles: ["Ballad", "Khaen"], genre: "Ballad, Khaen",
                versions: { create: { versionNumber: 1, lyrics: "a\nb" } },
            },
        });
    });

    it("updates only the given fields and always moves updatedAt; no styles leave genre empty", async () => {
        const { db, calls } = fakeDb();
        await Repo.update(SONG, { styles: [] }, db);
        const data = (calls.update?.[0] as { data: Record<string, unknown> }).data;
        expect(Object.keys(data).sort()).toEqual(["genre", "styles", "updatedAt"]);
        expect(data.styles).toEqual([]);
        expect(data.genre).toBeNull();
        expect(data.updatedAt).toBeInstanceOf(Date);
    });

    it("keeps the last change of a song when only its heart changes, so the order of the list stays", async () => {
        const { db, calls } = fakeDb();
        const updatedAt = new Date("2026-12-01T00:00:00.000Z");
        await Repo.setFavorite({ id: SONG, updatedAt }, true, db);
        expect(calls.update?.[0]).toMatchObject({ where: { id: SONG }, data: { isFavorite: true, updatedAt } });
    });

    it("looks for favorites only among the caller's own songs, also together with a search", async () => {
        const wheres: Record<string, unknown>[] = [];
        patch(prisma, "$transaction", (async () => [[], 0]) as never);
        patch(prisma.song, "count", (() => null) as never);
        patch(prisma.song, "findMany", ((args: { where: Record<string, unknown> }) => void wheres.push(args.where)) as never);

        await Repo.findSongs(USER, { favoritesOnly: true, search: "love" }, 0, 20);
        await Repo.findSongs(USER, {}, 0, 20);

        expect(wheres[0]).toMatchObject({ userId: USER, isFavorite: true });
        expect(wheres[0]!.OR).toHaveLength(3);
        expect(wheres[1]).toEqual({ userId: USER });
    });

    it("finds a folder and the songs in it only among the caller's own", async () => {
        const { db, calls } = fakeDb();
        await Repo.findOwnFolder(USER, "f", db);
        expect(calls.findFolder?.[0]).toMatchObject({ where: { id: "f", userId: USER } });

        const wheres: unknown[] = [];
        patch(prisma, "$transaction", (async () => [[], 0]) as never);
        patch(prisma.song, "count", (() => null) as never);
        patch(prisma.song, "findMany", ((args: { where: unknown }) => void wheres.push(args.where)) as never);
        await Repo.findSongs(USER, { folderId: "f" }, 0, 20);
        expect(wheres).toEqual([{ userId: USER, folderId: "f" }]);
    });

    it("moves a song to a folder or out of it, and leaves the folder alone when it is not sent", async () => {
        const { db, calls } = fakeDb();
        const written = () => (calls.update?.[0] as { data: Record<string, unknown> }).data;
        await Repo.update(SONG, { folderId: "f" }, db);
        expect(written().folderId).toBe("f");
        await Repo.update(SONG, { folderId: null }, db);
        expect(written().folderId).toBeNull();
        await Repo.update(SONG, { title: "New" }, db);
        expect(written()).not.toHaveProperty("folderId");
    });

    it("leaves the styles alone when an update does not send them", async () => {
        const { db, calls } = fakeDb();
        await Repo.update(SONG, { title: "New" }, db);
        expect(Object.keys((calls.update?.[0] as { data: object }).data).sort()).toEqual(["title", "updatedAt"]);
    });
});
