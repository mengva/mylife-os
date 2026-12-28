// Everything is imported after the env is loaded, so mark the file as a module for top-level await.
export {};

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ describeProcedures }, { getMusicMessage }, { MusicLibraryServices: Library }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/music/locale.music"),
    import("../library.services"),
]);

const ID = "55555555-5555-4555-8555-555555555555";
const LISTEN = { audioId: ID, source: "LIBRARY", status: "PAUSED", lastPosition: 30, listenedSeconds: 20 };

describeProcedures(
    "music library router",
    [
        {
            path: "music.library.list", service: Library, method: "list",
            input: { kind: "DEMO", search: "love", songId: ID, folderId: ID, sort: "title", page: 1, limit: 20 }, invalid: { songId: "x" },
        },
        { path: "music.library.stats", service: Library, method: "stats" },
        {
            path: "music.library.history", service: Library, method: "history",
            input: { page: 1, limit: 20 }, invalid: { limit: 500 },
        },
        {
            path: "music.library.recordListen", service: Library, method: "recordListen", message: "listenRecorded",
            input: { ...LISTEN, listenId: ID }, invalid: { ...LISTEN, listenId: "x" },
        },
        // The player of before sends no listen id.
        {
            path: "music.library.recordListen", service: Library, method: "recordListen", message: "listenRecorded",
            input: LISTEN, invalid: { ...LISTEN, status: "PLAYING" },
        },
    ],
    { get: getMusicMessage as never, logTag: "[music]" }
);

const { describe, expect, it } = await import("bun:test");
const { getMusicLibraryValidation } = await import("@workspace/shared/schema/music");

describe("shared listen schema", () => {
    it("explains a wrong listen id in Lao", () => {
        const result = getMusicLibraryValidation("lo").zodValidationRecordListen.safeParse({ ...LISTEN, listenId: "x" });
        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(["listenId"]);
        expect(result.error?.issues[0]?.message).toMatch(/[\u0E80-\u0EFF]/);
    });
});
