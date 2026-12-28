// Everything is imported after the env is loaded, so mark the file as a module for top-level await.
export {};

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ describeProcedures }, { getMusicMessage }, { MusicUploadServices: Upload }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/music/locale.music"),
    import("../upload.services"),
]);

const ID = "55555555-5555-4555-8555-555555555555";
const OTHER = "66666666-6666-4666-8666-666666666666";

describeProcedures(
    "music upload router",
    [
        {
            path: "music.upload.createUpload", service: Upload, method: "createUpload",
            input: { fileName: "ເດໂມ 1.MP3", sizeBytes: 2048 }, invalid: { fileName: "cover.png", sizeBytes: 2048 },
        },
        {
            path: "music.upload.confirm", service: Upload, method: "confirm", message: "audioUploaded",
            input: { assetId: ID, songId: OTHER, kind: "DEMO", title: "Take 1", isPrimary: true },
            invalid: { assetId: ID, songId: OTHER, kind: "VIDEO" },
        },
        {
            path: "music.upload.confirm", service: Upload, method: "confirm", message: "audioUploaded",
            input: { assetId: ID, kind: "DEMO", isPrimary: false },
            invalid: { assetId: ID, versionId: OTHER, kind: "DEMO" }, // a version without its song
        },
        {
            path: "music.upload.recent", service: Upload, method: "recent",
            input: { page: 2, limit: 6 }, invalid: { limit: 500 },
        },
        {
            path: "music.upload.remove", service: Upload, method: "remove", message: "audioDeleted",
            input: { id: ID }, invalid: { id: "x" }, args: (input) => [input.id],
        },
    ],
    { get: getMusicMessage as never, logTag: "[music]" }
);

// The same shared schema checks a file in the browser, so its rules are checked here too.
const { describe, expect, it } = await import("bun:test");
const { getMusicUploadValidation } = await import("@workspace/shared/schema/music");
const { MEDIA_AUDIO_MAX_BYTES } = await import("@workspace/shared/schema/media");

describe("shared audio upload schema", () => {
    const message = (locale: "en" | "lo", input: unknown) =>
        getMusicUploadValidation(locale).zodValidationCreateAudioUpload.safeParse(input).error?.issues[0]?.message ?? null;

    it("accepts the audio formats up to the size limit", () => {
        for (const extension of ["mp3", "WAV", "m4a", "flac", "ogg"]) {
            expect(message("en", { fileName: `a.${extension}`, sizeBytes: MEDIA_AUDIO_MAX_BYTES })).toBeNull();
        }
    });

    it("needs no song, but a version needs its song", () => {
        const confirm = (locale: "en" | "lo", input: object) =>
            getMusicUploadValidation(locale).zodValidationConfirmAudioUpload.safeParse({ assetId: ID, kind: "DEMO", ...input }).error?.issues[0]?.message ?? null;
        expect(confirm("en", {})).toBeNull();
        expect(confirm("en", { songId: OTHER, versionId: ID })).toBeNull();
        expect(confirm("en", { songId: "x" })).not.toBeNull();
        expect(confirm("en", { versionId: ID })).toBe("Choose the song this version belongs to");
        expect(confirm("lo", { versionId: ID })).toBe("ກະລຸນາເລືອກເພງຂອງເວີຊັນນີ້");
    });

    it("explains other files in the user's language", () => {
        expect(message("lo", { fileName: "a.mp4", sizeBytes: 1 })).toBe("ອັບໂຫຼດໄດ້ສະເພາະໄຟລ໌ສຽງ MP3, WAV, M4A, FLAC, OGG");
        expect(message("en", { fileName: "a.mp3", sizeBytes: MEDIA_AUDIO_MAX_BYTES + 1 })).toBe("The file must be at most 50 MB");
        expect(message("en", { fileName: "a.mp3", sizeBytes: 0 })).toBe("The file is empty");
    });
});
