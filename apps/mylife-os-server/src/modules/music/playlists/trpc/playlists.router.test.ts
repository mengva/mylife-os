// Everything is imported after the env is loaded, so mark the file as a module for top-level await.
export {};

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ describeProcedures }, { getMusicMessage }, { MusicPlaylistsServices: Playlists }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/music/locale.music"),
    import("../playlists.services"),
]);

const ID = "55555555-5555-4555-8555-555555555555";
const OTHER = "66666666-6666-4666-8666-666666666666";

describeProcedures(
    "music playlists router",
    [
        { path: "music.playlists.list", service: Playlists, method: "list" },
        {
            path: "music.playlists.get", service: Playlists, method: "get",
            input: { id: ID }, invalid: { id: "x" }, args: (input) => [input.id],
        },
        {
            path: "music.playlists.create", service: Playlists, method: "create", message: "playlistCreated",
            input: { name: "ເພງແລ່ນ", description: "5 km" }, invalid: { name: "  " },
        },
        {
            path: "music.playlists.remove", service: Playlists, method: "remove", message: "playlistDeleted",
            input: { id: ID }, invalid: {}, args: (input) => [input.id],
        },
        {
            path: "music.playlists.addAudio", service: Playlists, method: "addAudio", message: "playlistAudioAdded",
            input: { playlistId: ID, audioId: OTHER }, invalid: { playlistId: ID },
        },
        {
            path: "music.playlists.removeAudio", service: Playlists, method: "removeAudio", message: "playlistAudioRemoved",
            input: { playlistId: ID, audioId: OTHER }, invalid: { audioId: OTHER },
        },
        {
            path: "music.playlists.moveAudio", service: Playlists, method: "moveAudio", message: "playlistAudioMoved",
            input: { playlistId: ID, audioId: OTHER, direction: "UP" }, invalid: { playlistId: ID, audioId: OTHER, direction: "LEFT" },
        },
    ],
    { get: getMusicMessage as never, logTag: "[music]" }
);
