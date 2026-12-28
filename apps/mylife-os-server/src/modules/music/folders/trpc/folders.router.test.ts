// Everything is imported after the env is loaded, so mark the file as a module for top-level await.
export {};

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ describeProcedures }, { getMusicMessage }, { MusicFoldersServices: Folders }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/music/locale.music"),
    import("../folders.services"),
]);

const ID = "55555555-5555-4555-8555-555555555555";

describeProcedures(
    "music folders router",
    [
        { path: "music.folders.list", service: Folders, method: "list" },
        {
            path: "music.folders.create", service: Folders, method: "create", message: "folderCreated",
            input: { name: "ລູກທຸ່ງ" }, invalid: { name: "  " },
        },
        {
            path: "music.folders.update", service: Folders, method: "update", message: "folderRenamed",
            input: { id: ID, name: "Pop" }, invalid: { id: ID },
        },
        // remove hands the service only the id
        {
            path: "music.folders.remove", service: Folders, method: "remove", message: "folderDeleted",
            input: { id: ID }, invalid: { id: "x" }, args: (input) => [input.id],
        },
    ],
    { get: getMusicMessage as never, logTag: "[music]" }
);

// The same shared schemas validate the web form, so their rules are checked here too.
const { describe, expect, it } = await import("bun:test");
const { getMusicFoldersValidation, SONG_FOLDER_NAME_MAX_LENGTH: MAX } = await import("@workspace/shared/schema/music");

describe("shared folder schemas", () => {
    const { zodValidationCreateSongFolder: create } = getMusicFoldersValidation("en");
    const { zodValidationCreateSongFolder: createLo } = getMusicFoldersValidation("lo");
    const message = (name: string) => createLo.safeParse({ name }).error?.issues[0]?.message;

    it("trims the name and accepts the longest one", () => {
        expect(create.parse({ name: " Pop " })).toEqual({ name: "Pop" });
        expect(create.safeParse({ name: "x".repeat(MAX) }).success).toBe(true);
    });

    it("refuses an empty and a too long name, with the message in Lao", () => {
        expect(message("  ")).toBe("ກະລຸນາລະບຸ ຊື່ໂຟນເດີ");
        expect(message("x".repeat(MAX + 1))).toBe(`ຊື່ໂຟນເດີ ຕ້ອງບໍ່ເກີນ ${MAX} ຕົວອັກສອນ`);
    });

    it("refuses HTML and links like every other text field", () => {
        expect(create.safeParse({ name: "<b>Pop</b>" }).success).toBe(false);
        expect(create.safeParse({ name: "https://example.com" }).success).toBe(false);
    });
});
