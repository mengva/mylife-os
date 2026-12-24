import { describe, expect, it, mock } from "bun:test";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const { MusicSongsRepository: Repo } = await import("./songs.repository");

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

    it("leaves the styles alone when an update does not send them", async () => {
        const { db, calls } = fakeDb();
        await Repo.update(SONG, { title: "New" }, db);
        expect(Object.keys((calls.update?.[0] as { data: object }).data).sort()).toEqual(["title", "updatedAt"]);
    });
});
