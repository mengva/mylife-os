// Everything is imported after the env is loaded, so mark the file as a module for top-level await.
export {};

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ describeProcedures }, { getMusicMessage }, { MusicVersionsServices: Versions }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/music/locale.music"),
    import("../versions.services"),
]);

const ID = "55555555-5555-4555-8555-555555555555";
const OTHER = "66666666-6666-4666-8666-666666666666";

describeProcedures(
    "music versions router",
    [
        {
            path: "music.versions.list", service: Versions, method: "list",
            input: { songId: ID }, invalid: { songId: "x" }, args: (input) => [input.songId],
        },
        {
            path: "music.versions.create", service: Versions, method: "create", message: "versionSaved",
            input: { songId: ID, lyrics: "one\ntwo", note: "New hook" }, invalid: { songId: OTHER, lyrics: "  " },
        },
    ],
    { get: getMusicMessage as never, logTag: "[music]" }
);
