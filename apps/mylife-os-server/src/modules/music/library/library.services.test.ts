import { afterEach, describe, expect, it } from "bun:test";
import { createPatcher } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ MusicLibraryServices: Library }, { MusicLibraryRepository: Repo }] = await Promise.all([
    import("./library.services"),
    import("./library.repository"),
]);

const { patch, restore } = createPatcher();
afterEach(restore);

const audio = (storageKey: string, assetKey: string) => ({
    id: "a1", kind: "DEMO", title: null, fileName: "demo.mp3", storageKey, asset: { storageKey: assetKey },
    mimeType: "audio/mpeg", sizeBytes: 10n, durationSeconds: 60, isPrimary: false, createdAt: new Date(0), versionId: null,
    song: { id: "s1", title: "Song", genre: null }, version: null,
});

describe("library audio URL", () => {
    it("plays the file of the media asset, not the legacy copy of its key", async () => {
        patch(Repo, "findAudios", async () => [[audio("legacy/key", "app/audio/u/a1")], 1] as never);
        const { items } = await Library.list({ userId: "u", locale: "en" }, { page: 1, limit: 20, sort: "newest" } as never);
        expect(items[0]!.streamUrl).toContain("/test-cloud/video/upload/");
        expect(items[0]!.streamUrl).toContain("app/audio/u/a1");
        expect(items[0]!.streamUrl).not.toContain("legacy/key");
    });
});
