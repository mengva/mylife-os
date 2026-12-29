// Everything is imported after the env is loaded, so mark the file as a module for top-level await.
export {};

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ describeProcedures }, { getSettingsMessage }, { TrashServices: Trash }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/settings/locale.settings"),
    import("../trash.services"),
]);

const ID = "55555555-5555-4555-8555-555555555555";

describeProcedures(
    "settings trash router",
    [
        { path: "settings.trash.list", service: Trash, method: "list", input: { page: 1, limit: 20, entity: "song" }, invalid: { entity: "file" } },
        {
            path: "settings.trash.restore", service: Trash, method: "restore", message: "trashRestored",
            input: { id: ID }, invalid: { id: "x" }, args: (input) => [input.id],
        },
        {
            path: "settings.trash.deleteForever", service: Trash, method: "deleteForever", message: "trashDeletedForever",
            input: { id: ID }, invalid: { id: "x" }, args: (input) => [input.id],
        },
        { path: "settings.trash.empty", service: Trash, method: "empty", message: "trashEmptied" },
    ],
    { get: getSettingsMessage as never, logTag: "[settings]", actor: { ipAddress: null, userAgent: "test" } }
);
