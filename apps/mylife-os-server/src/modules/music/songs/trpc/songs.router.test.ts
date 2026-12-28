// Everything is imported after the env is loaded, so mark the file as a module for top-level await.
export {};

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ describeProcedures }, { getMusicMessage }, { MusicSongsServices: Songs }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/music/locale.music"),
    import("../songs.services"),
]);

const SONG = "55555555-5555-4555-8555-555555555555";

describeProcedures(
    "music songs router",
    [
        {
            path: "music.songs.list", service: Songs, method: "list",
            input: { search: "love", favoritesOnly: true, folderId: SONG, page: 1, limit: 20 }, invalid: { limit: 500 },
        },
        // get and remove hand the service only the id
        { path: "music.songs.get", service: Songs, method: "get", input: { id: SONG }, invalid: { id: "x" }, args: (input) => [input.id] },
        {
            path: "music.songs.create", service: Songs, method: "create", message: "songCreated",
            input: { title: "ດອກຈຳປາ", styles: ["Slow ballad", "Khaen"], lyrics: "line one\nline two" },
            invalid: { title: "No lyrics", lyrics: "   " },
        },
        {
            path: "music.songs.update", service: Songs, method: "update", message: "songUpdated",
            input: { id: SONG, lyrics: "new words" },
            invalid: { id: SONG }, // nothing to change
        },
        {
            path: "music.songs.remove", service: Songs, method: "remove", message: "songDeleted",
            input: { id: SONG }, invalid: {}, args: (input) => [input.id],
        },
        // The message depends on the input: a new cover or a removed one.
        {
            path: "music.songs.setCover", service: Songs, method: "setCover", message: "songCoverUpdated",
            input: { id: SONG, assetId: "66666666-6666-4666-8666-666666666666" }, invalid: { id: SONG, assetId: "x" },
        },
        {
            path: "music.songs.setCover", service: Songs, method: "setCover", message: "songCoverRemoved",
            input: { id: SONG, assetId: null }, invalid: { id: SONG },
        },
        // The message depends on the input: a heart given or taken away.
        {
            path: "music.songs.setFavorite", service: Songs, method: "setFavorite", message: "songFavoriteAdded",
            input: { id: SONG, isFavorite: true }, invalid: { id: SONG },
        },
        {
            path: "music.songs.setFavorite", service: Songs, method: "setFavorite", message: "songFavoriteRemoved",
            input: { id: SONG, isFavorite: false }, invalid: { id: "x", isFavorite: false },
        },
        {
            path: "music.songs.importMany", service: Songs, method: "importMany", message: "songsImported",
            input: { songs: [{ title: "One", styles: ["Pop"], lyrics: "a" }, { title: "Two", styles: [], lyrics: "b" }] },
            invalid: { songs: [] },
        },
    ],
    { get: getMusicMessage as never, logTag: "[music]" }
);

// The same shared schemas validate the web form, so their rules are checked here too.
const { describe, expect, it } = await import("bun:test");
const { getMusicSongsValidation, SONG_IMPORT_MAX_SONGS, SONG_LYRICS_MAX_LENGTH, SONG_STYLES_MAX, SONG_TITLE_MAX_LENGTH } = await import(
    "@workspace/shared/schema/music"
);

describe("shared song schemas", () => {
    const en = getMusicSongsValidation("en");
    const lo = getMusicSongsValidation("lo");
    const firstMessage = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
        result.success ? null : result.error?.issues[0]?.message;

    it("accepts a song without styles and keeps line breaks inside the lyrics", () => {
        const parsed = en.zodValidationCreateSong.parse({ title: " ດອກຈຳປາ ", lyrics: " one\ntwo " });
        expect(parsed).toEqual({ title: "ດອກຈຳປາ", styles: [], lyrics: "one\ntwo" });
    });

    it("drops empty style boxes and keeps a repeated style once", () => {
        const parsed = en.zodValidationCreateSong.parse({ title: "a", lyrics: "a", styles: [" Pop ", "", "  ", "pop", "Slow\nballad"] });
        expect(parsed.styles).toEqual(["Pop", "Slow\nballad"]);
    });

    it("limits the number of styles, with the message in Lao", () => {
        const styles = Array.from({ length: SONG_STYLES_MAX + 1 }, (_, i) => `Style ${i}`);
        expect(firstMessage(lo.zodValidationCreateSong.safeParse({ title: "a", lyrics: "a", styles })))
            .toBe(`ເພີ່ມສະໄຕລ໌ໄດ້ບໍ່ເກີນ ${SONG_STYLES_MAX} ອັນ`);
        expect(en.zodValidationCreateSong.safeParse({ title: "a", lyrics: "a", styles: styles.slice(1) }).success).toBe(true);
    });

    it("refuses HTML in a style", () => {
        expect(en.zodValidationCreateSong.safeParse({ title: "a", lyrics: "a", styles: ["ok", "<i>x</i>"] }).success).toBe(false);
    });

    it("limits the length of the name and the lyrics, with the message in Lao", () => {
        expect(firstMessage(lo.zodValidationCreateSong.safeParse({ title: "x".repeat(SONG_TITLE_MAX_LENGTH + 1), lyrics: "a" })))
            .toBe(`ຊື່ເພງ ຕ້ອງບໍ່ເກີນ ${SONG_TITLE_MAX_LENGTH} ຕົວອັກສອນ`);
        expect(en.zodValidationCreateSong.safeParse({ title: "a", lyrics: "x".repeat(SONG_LYRICS_MAX_LENGTH + 1) }).success).toBe(false);
        expect(firstMessage(lo.zodValidationCreateSong.safeParse({ title: "a", lyrics: "" }))).toBe("ກະລຸນາລະບຸ ເນື້ອເພງ");
    });

    it("refuses HTML and links like every other text field", () => {
        expect(en.zodValidationCreateSong.safeParse({ title: "<b>x</b>", lyrics: "a" }).success).toBe(false);
        expect(en.zodValidationCreateSong.safeParse({ title: "a", lyrics: "see https://example.com" }).success).toBe(false);
    });

    it("imports at most SONG_IMPORT_MAX_SONGS songs per request", () => {
        const songs = Array.from({ length: SONG_IMPORT_MAX_SONGS + 1 }, (_, i) => ({ title: `Song ${i}`, lyrics: "a" }));
        expect(firstMessage(lo.zodValidationImportSongs.safeParse({ songs })))
            .toBe(`ນຳເຂົ້າໄດ້ບໍ່ເກີນ ${SONG_IMPORT_MAX_SONGS} ເພງຕໍ່ຄັ້ງ`);
        expect(en.zodValidationImportSongs.safeParse({ songs: songs.slice(1) }).success).toBe(true);
    });

    it("lets only the editor of a song without lyrics leave them empty", () => {
        const { zodValidationSongWithoutLyricsForm: form, zodValidationCreateSong: create } = getMusicSongsValidation("en");
        const song = { title: "DJ part 5", styles: [], lyrics: "  " };
        expect(form.parse(song)).toEqual({ ...song, lyrics: "" });
        expect(form.safeParse({ ...song, title: "" }).success).toBe(false);
        expect(create.safeParse(song).success).toBe(false);
    });

    it("needs a clear yes or no for a favorite, with the message in Lao", () => {
        const id = "55555555-5555-4555-8555-555555555555";
        expect(firstMessage(lo.zodValidationSetSongFavorite.safeParse({ id }))).toBe("ກະລຸນາລະບຸ ເພງທີ່ມັກ");
        expect(firstMessage(lo.zodValidationSetSongFavorite.safeParse({ id, isFavorite: "yes" }))).toBe("ກະລຸນາລະບຸ ເພງທີ່ມັກ");
        expect(en.zodValidationSetSongFavorite.parse({ id, isFavorite: false })).toEqual({ id, isFavorite: false });
    });

    it("takes a folder, none (null) or nothing about it, and explains a wrong one in Lao", () => {
        const id = "55555555-5555-4555-8555-555555555555";
        const song = { title: "a", styles: [], lyrics: "a" };
        for (const folderId of [id, null]) {
            expect(en.zodValidationUpdateSong.parse({ id, folderId })).toEqual({ id, folderId });
            expect(en.zodValidationCreateSong.parse({ ...song, folderId })).toEqual({ ...song, folderId });
        }
        expect(en.zodValidationCreateSong.parse(song)).toEqual(song);
        expect(firstMessage(lo.zodValidationUpdateSong.safeParse({ id, folderId: "x" }))).toBe("ຮູບແບບ ID ໂຟນເດີເພງ ບໍ່ຖືກຕ້ອງ");
    });

    it("refuses an update that changes nothing or carries unknown fields", () => {
        const id = "55555555-5555-4555-8555-555555555555";
        expect(firstMessage(lo.zodValidationUpdateSong.safeParse({ id }))).toBe("ກະລຸນາປ່ຽນຢ່າງໜ້ອຍໜຶ່ງຊ່ອງ");
        expect(en.zodValidationUpdateSong.safeParse({ id, title: "a", userId: id }).success).toBe(false);
    });
});
